import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AiCategory, AiPriority, ClassifiedBy, TicketStatus } from '@prisma/client';

export class AiClassificationEntity {
  @ApiProperty() id!: string;
  @ApiProperty() ticketId!: string;
  @ApiProperty({ enum: AiCategory }) category!: AiCategory;
  @ApiProperty({ enum: AiPriority }) priority!: AiPriority;
  @ApiProperty({ example: 0.95 }) confidenceScore!: number;
  @ApiProperty() reasoning!: string;
  @ApiProperty({ example: true }) isLatest!: boolean;
  @ApiProperty({ enum: ClassifiedBy }) classifiedBy!: ClassifiedBy;
  @ApiProperty() createdAt!: number;
  @ApiProperty() createdBy!: string;
}

export class JiraInfoEntity {
  @ApiProperty({ example: 'SUP-101' }) issueKey!: string;
  @ApiProperty({ example: 'https://company.atlassian.net/browse/SUP-101' })
  issueUrl!: string;
  @ApiProperty({ example: 1718000000, description: 'Unix epoch seconds when the Jira issue was created' })
  createdAt!: number;
}

export class TicketEntity {
  @ApiProperty({ example: 'uuid-v4' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty() description!: string;
  @ApiProperty() customerName!: string;
  @ApiProperty() customerEmail!: string;
  @ApiProperty({ enum: TicketStatus }) status!: TicketStatus;
  @ApiProperty() createdAt!: number;
  @ApiPropertyOptional() updatedAt!: number | null;
  @ApiProperty() createdBy!: string;
  @ApiPropertyOptional() updatedBy!: string | null;
  @ApiProperty() isActive!: boolean;
  @ApiProperty() isDeleted!: boolean;
  @ApiPropertyOptional({ type: () => AiClassificationEntity, nullable: true })
  classification!: AiClassificationEntity | null;
  @ApiProperty({ example: true }) aiTagged!: boolean;
  @ApiPropertyOptional({ type: () => JiraInfoEntity, nullable: true })
  jira!: JiraInfoEntity | null;
}

export class PaginatedTicketsEntity {
  @ApiProperty({ type: [TicketEntity] }) items!: TicketEntity[];
  @ApiProperty({ example: { total: 100, page: 1, limit: 10, totalPages: 10 } })
  meta!: { total: number; page: number; limit: number; totalPages: number };
}
