/**
 * Abstraction layer for any external issue-tracking system.
 * Implementing this interface allows future providers (GitHub Issues,
 * Linear, Azure DevOps, Trello) to be swapped in without touching
 * any business logic.
 */

export interface IssueInput {
  /** Internal ticket ID — stored in the issue description for traceability */
  ticketId: string;
  title: string;
  description: string;
  /** Priority label as returned by the AI classifier (HIGH, CRITICAL, etc.) */
  priority: string;
  customerName: string;
  customerEmail: string;
}

export interface IssueResult {
  /** Provider-specific issue identifier, e.g. "SUP-101" */
  issueKey: string;
  /** Full URL to the issue in the external system */
  issueUrl: string;
}

export interface IssueTrackerProvider {
  /**
   * Creates an issue in the external tracking system.
   * Must throw a typed exception on failure — never swallow errors silently.
   */
  createIssue(input: IssueInput): Promise<IssueResult>;

  /**
   * Adds a comment to an existing issue in the external tracking system.
   * Used to notify the engineering team when a linked support ticket is closed.
   * Must throw a typed exception on failure.
   */
  addComment(issueKey: string, comment: string): Promise<void>;
}

