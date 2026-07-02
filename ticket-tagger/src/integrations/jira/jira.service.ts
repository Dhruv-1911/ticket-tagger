import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../../config/configuration';
import { AppLogger } from '../../logger/logger.service';
import { JiraApiException } from '../../common/exceptions/jira-api.exception';
import {
  IssueInput,
  IssueResult,
  IssueTrackerProvider,
} from './interfaces/issue-tracker.interface';
import {
  JIRA_PRIORITY_MAP,
  JiraAdfDocument,
  JiraCreateIssuePayload,
  JiraCreateIssueResponse,
  JiraErrorResponse,
} from './jira.types';

@Injectable()
export class JiraService implements IssueTrackerProvider {
  private readonly baseUrl: string;
  private readonly projectKey: string;
  private readonly issueType: string;
  private readonly authHeader: string;

  constructor(
    private readonly configService: ConfigService<AppConfig>,
    private readonly logger: AppLogger,
  ) {
    const jiraConfig = this.configService.get<AppConfig['jira']>('jira')!;
    this.baseUrl = jiraConfig.baseUrl;
    this.projectKey = jiraConfig.projectKey;
    this.issueType = jiraConfig.issueType;
    // Jira uses Basic auth: base64(email:api_token)
    const credentials = Buffer.from(
      `${jiraConfig.email}:${jiraConfig.apiToken}`,
    ).toString('base64');
    this.authHeader = `Basic ${credentials}`;
  }

  /**
   * Creates a Jira issue via the Atlassian Cloud REST API v3.
   * Throws JiraApiException on any failure — caller is responsible for
   * catching and deciding whether to propagate or swallow.
   */
  async createIssue(input: IssueInput): Promise<IssueResult> {
    this.logger.logObject(
      { event: 'jira_issue_creation_started', ticketId: input.ticketId },
      'JiraService',
    );

    const payload = this.buildPayload(input);
    const url = `${this.baseUrl}/rest/api/3/issue`;

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: this.authHeader,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.logObject(
        { event: 'jira_issue_creation_failed', ticketId: input.ticketId, error: message },
        'JiraService',
      );
      throw new JiraApiException(input.ticketId, `Network error: ${message}`);
    }

    if (!response.ok) {
      const errorBody = await this.parseErrorBody(response);
      this.logger.logObject(
        {
          event: 'jira_issue_creation_failed',
          ticketId: input.ticketId,
          error: errorBody,
          statusCode: response.status,
        },
        'JiraService',
      );
      throw new JiraApiException(
        input.ticketId,
        `HTTP ${response.status}: ${errorBody}`,
      );
    }

    const body = (await response.json()) as JiraCreateIssueResponse;
    const issueKey = body.key;
    const issueUrl = `${this.baseUrl}/browse/${issueKey}`;

    this.logger.logObject(
      { event: 'jira_issue_created', ticketId: input.ticketId, issueKey },
      'JiraService',
    );

    return { issueKey, issueUrl };
  }

  /**
   * Adds a comment to a Jira issue via Atlassian Cloud REST API v3.
   * Used instead of deleting the issue — preserves audit trail on both sides.
   * Logs failures, propagates errors as JiraApiException.
   */
  async addComment(issueKey: string, comment: string): Promise<void> {
    this.logger.logObject(
      { event: 'jira_comment_started', issueKey },
      'JiraService',
    );

    const url = `${this.baseUrl}/rest/api/3/issue/${issueKey}/comment`;

    const body = {
      body: {
        version: 1,
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: comment }],
          },
        ],
      },
    };

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: this.authHeader,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.logObject(
        { event: 'jira_comment_failed', issueKey, error: message },
        'JiraService',
      );
      throw new JiraApiException(issueKey, `Network error: ${message}`);
    }

    if (!response.ok) {
      const errorBody = await this.parseErrorBody(response);
      this.logger.logObject(
        {
          event: 'jira_comment_failed',
          issueKey,
          error: errorBody,
          statusCode: response.status,
        },
        'JiraService',
      );
      throw new JiraApiException(
        issueKey,
        `HTTP ${response.status}: ${errorBody}`,
      );
    }

    this.logger.logObject(
      { event: 'jira_comment_added', issueKey },
      'JiraService',
    );
  }

  // ── Private helpers ──────────────────────────────────────────────────────────

  /**
   * Builds the Jira REST API v3 payload from the ticket input.
   * Uses Atlassian Document Format (ADF) for the description field.
   */
  private buildPayload(input: IssueInput): JiraCreateIssuePayload {
    const jiraPriority = JIRA_PRIORITY_MAP[input.priority] ?? 'Medium';

    const description: JiraAdfDocument = {
      version: 1,
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: `Ticket ID: ${input.ticketId}` }],
        },
        {
          type: 'paragraph',
          content: [{ type: 'text', text: input.description }],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: `Reported by: ${input.customerName ?? 'Unknown'} <${input.customerEmail}>`,
            },
          ],
        },
      ],
    };

    return {
      fields: {
        project: { key: this.projectKey },
        summary: input.title,
        description,
        issuetype: { name: this.issueType },
        priority: { name: jiraPriority },
        labels: ['auto-created', 'ticket-tagger'],
      },
    };
  }

  /**
   * Attempts to parse a Jira error body into a readable string.
   * Never throws — returns a fallback string on parse failure.
   */
  private async parseErrorBody(response: Response): Promise<string> {
    try {
      const body = (await response.json()) as JiraErrorResponse;
      const messages = [
        ...(body.errorMessages ?? []),
        ...Object.values(body.errors ?? {}),
      ];
      return messages.length > 0 ? messages.join('; ') : `status ${response.status}`;
    } catch {
      return `status ${response.status}`;
    }
  }
}
