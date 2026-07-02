import { NotFoundException } from '@nestjs/common';

export class TicketNotFoundException extends NotFoundException {
  constructor(id: string) {
    super(`Ticket with ID ${id} not found`);
  }
}
