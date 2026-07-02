/**
 * Typed shapes for Jira Cloud REST API v3.
 * Reference: https://developer.atlassian.com/cloud/jira/platform/rest/v3/
 *
 * Only the fields we read/write are modelled — no `any` used anywhere.
 */

// ── Request ─────────────────────────────────────────────────────────────────

export interface JiraCreateIssuePayload {
  fields: {
    project: { key: string };
    summary: string;
    description: JiraAdfDocument;
    issuetype: { name: string };
    priority: { name: string };
    labels: string[];
  };
}

/**
 * Atlassian Document Format (ADF) — minimal subset for plain paragraphs.
 */
export interface JiraAdfDocument {
  version: 1;
  type: 'doc';
  content: JiraAdfParagraph[];
}

export interface JiraAdfParagraph {
  type: 'paragraph';
  content: JiraAdfText[];
}

export interface JiraAdfText {
  type: 'text';
  text: string;
}

// ── Response ─────────────────────────────────────────────────────────────────

export interface JiraCreateIssueResponse {
  id: string;
  key: string;
  self: string;
}

export interface JiraErrorResponse {
  errorMessages: string[];
  errors: Record<string, string>;
}

// ── Priority mapping ──────────────────────────────────────────────────────────

/**
 * Maps internal AI priority values to Jira's built-in priority names.
 */
export const JIRA_PRIORITY_MAP: Record<string, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Highest',
};
