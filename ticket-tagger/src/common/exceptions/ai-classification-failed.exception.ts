/** Thrown internally when an AI classification attempt fails — never propagated as HTTP error */
export class AiClassificationFailedException extends Error {
  constructor(
    public readonly ticketId: string,
    public readonly reason: string,
    public readonly cause?: Error,
  ) {
    super(`AI classification failed for ticket ${ticketId}: ${reason}`);
    this.name = 'AiClassificationFailedException';
  }
}
