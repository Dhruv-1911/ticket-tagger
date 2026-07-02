import { BadGatewayException } from '@nestjs/common';

/**
 * Thrown when the Jira REST API returns a non-2xx response
 * or when the HTTP request itself fails (network error, DNS, etc.).
 */
export class JiraApiException extends BadGatewayException {
  constructor(ticketId: string, reason: string) {
    super(`Jira issue creation failed for ticket ${ticketId}: ${reason}`);
  }
}
