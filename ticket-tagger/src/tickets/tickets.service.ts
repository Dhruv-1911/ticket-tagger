import { Injectable } from '@nestjs/common';
import {
  AiCategory,
  AiClassification,
  AiPriority,
  AuditAction,
  ClassifiedBy,
  Prisma,
  Ticket,
  TicketStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TaggingService } from '../tagging/tagging.service';
import { AuditService } from '../audit/audit.service';
import { AppLogger } from '../logger/logger.service';
import { JiraService } from '../integrations/jira/jira.service';
import { TicketNotFoundException } from '../common/exceptions/ticket-not-found.exception';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import { JiraInfoEntity, PaginatedTicketsEntity, TicketEntity } from './entities/ticket.entity';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from '../config/configuration';

type TicketWithClassification = Ticket & {
  classifications: AiClassification[];
};

/** Criteria that trigger automatic Jira issue creation */
const JIRA_TRIGGER_CATEGORIES = new Set<string>(['TECHNICAL_ISSUE', 'BUG_REPORT']);
const JIRA_TRIGGER_PRIORITIES = new Set<string>(['HIGH', 'CRITICAL']);

function shouldCreateJiraIssue(category: string, priority: string): boolean {
  return JIRA_TRIGGER_CATEGORIES.has(category) && JIRA_TRIGGER_PRIORITIES.has(priority);
}

function now(): number {
  return Math.floor(Date.now() / 1000);
}

function toEntity(
  ticket: TicketWithClassification,
  aiTagged: boolean,
): TicketEntity {
  const { classifications, ...rest } = ticket;
  const latest = classifications[0] ?? null;

  // Map jira fields from the Prisma row into a typed sub-object
  const jira: JiraInfoEntity | null =
    rest.jiraIssueKey && rest.jiraIssueUrl && rest.jiraCreatedAt
      ? {
          issueKey: rest.jiraIssueKey,
          issueUrl: rest.jiraIssueUrl,
          createdAt: rest.jiraCreatedAt,
        }
      : null;

  return { ...rest, classification: latest, aiTagged, jira } as unknown as TicketEntity;
}

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly taggingService: TaggingService,
    private readonly auditService: AuditService,
    private readonly logger: AppLogger,
    private readonly jiraService: JiraService,
    private readonly configService: ConfigService<AppConfig>,
  ) {}

  /**
   * Creates a ticket, synchronously calls OpenAI for classification,
   * persists the classification, writes audit logs, and returns the enriched ticket.
   * If classification fails the ticket is still returned with classification: null.
   */
  async create(dto: CreateTicketDto): Promise<TicketEntity> {
    const actor = dto.createdBy ?? 'system';

    // 1. Persist ticket
    const ticket = await this.prisma.ticket.create({
      data: {
        title: dto.title,
        description: dto.description,
        customerName: dto.customerName,
        customerEmail: dto.customerEmail,
        status: TicketStatus.OPEN,
        isActive: true,
        isDeleted: false,
        createdBy: actor,
      },
      include: { classifications: { where: { isLatest: true } } },
    });

    // 2. Audit: CREATED
    await this.auditService.log({
      entityType: 'Ticket',
      entityId: ticket.id,
      action: AuditAction.CREATED,
      createdBy: actor,
      metadata: { title: ticket.title, customerEmail: ticket.customerEmail },
    });

    // 3. Call OpenAI
    const result = await this.taggingService.classifyTicket({
      id: ticket.id,
      title: ticket.title,
      description: ticket.description,
    });

    if (!result) {
      this.logger.warn(
        `AI classification skipped for ticket ${ticket.id}`,
        'TicketsService',
      );
      return toEntity(ticket, false);
    }

    // 4. Persist classification (transaction: demote old → insert new)
    const classification = await this.taggingService.saveClassification(
      ticket.id,
      result,
      ClassifiedBy.AUTO,
      'system',
    );

    // 5. Audit: TAGGED
    await this.auditService.log({
      entityType: 'AiClassification',
      entityId: classification.id,
      action: AuditAction.TAGGED,
      createdBy: 'system',
      metadata: {
        ticketId: ticket.id,
        category: result.category,
        priority: result.priority,
        confidence: result.confidence,
      },
    });

    // 6. Auto-create Jira issue if the ticket meets the criteria
    let updatedTicket: TicketWithClassification = { ...ticket, classifications: [classification] };
    if (shouldCreateJiraIssue(result.category, result.priority)) {
      updatedTicket = await this.triggerJiraIssue(updatedTicket, result.category, result.priority);
    }

    return toEntity(updatedTicket, true);
  }

  /**
   * Returns a paginated, filtered, and sorted list of active tickets.
   */
  async findAll(query: QueryTicketsDto): Promise<PaginatedTicketsEntity> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const where: Prisma.TicketWhereInput = {
      isDeleted: false,
      ...(query.status && { status: query.status }),
      ...(query.category && { classifications: { some: { category: query.category, isLatest: true } } }),
      ...(query.priority && { classifications: { some: { priority: query.priority, isLatest: true } } }),
      ...(query.search && {
        OR: [
          { title: { contains: query.search, mode: Prisma.QueryMode.insensitive } },
          { description: { contains: query.search, mode: Prisma.QueryMode.insensitive } },
        ],
      }),
    };

    let orderBy: Prisma.TicketOrderByWithRelationInput;
    if (query.sortBy === 'priority') {
      orderBy = { classifications: { _count: query.sortOrder ?? 'desc' } };
    } else {
      orderBy = { [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc' };
    }

    const [tickets, total] = await this.prisma.$transaction([
      this.prisma.ticket.findMany({
        where,
        include: { classifications: { where: { isLatest: true } } },
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.ticket.count({ where }),
    ]);

    return {
      items: tickets.map((t) => toEntity(t, t.classifications.length > 0)) as unknown as TicketEntity[],
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Returns a single active ticket with its AI classification.
   * Throws TicketNotFoundException if not found or soft-deleted.
   */
  async findOne(id: string): Promise<TicketEntity> {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id, isDeleted: false },
      include: { classifications: { where: { isLatest: true } } },
    });

    if (!ticket) throw new TicketNotFoundException(id);

    return toEntity(ticket, ticket.classifications.length > 0);
  }

  /**
   * Updates mutable ticket fields and writes an UPDATED audit log.
   */
  async update(id: string, dto: UpdateTicketDto): Promise<TicketEntity> {
    const existing = await this.prisma.ticket.findFirst({
      where: { id, isDeleted: false },
    });
    if (!existing) throw new TicketNotFoundException(id);

    const actor = dto.updatedBy ?? 'system';

    const updated = await this.prisma.ticket.update({
      where: { id },
      data: {
        ...(dto.title && { title: dto.title }),
        ...(dto.description && { description: dto.description }),
        ...(dto.status && { status: dto.status }),
        updatedAt: now(),
        updatedBy: actor,
      },
      include: { classifications: { where: { isLatest: true } } },
    });

    await this.auditService.log({
      entityType: 'Ticket',
      entityId: id,
      action: AuditAction.UPDATED,
      createdBy: actor,
      metadata: { changes: dto },
    });

    return toEntity(updated, updated.classifications.length > 0);
  }

  /**
   * Soft-deletes a ticket by setting isDeleted, deletedAt, and deletedBy.
   * Writes a DELETED audit log.
   */
  async remove(id: string, deletedBy = 'system'): Promise<void> {
    const existing = await this.prisma.ticket.findFirst({
      where: { id, isDeleted: false },
    });
    if (!existing) throw new TicketNotFoundException(id);

    let jiraCommented = false;
    let jiraError: string | undefined;

    if (existing.jiraIssueKey) {
      const jiraConfig = this.configService.get<AppConfig['jira']>('jira')!;
      if (jiraConfig.enabled) {
        try {
          await this.jiraService.addComment(
            existing.jiraIssueKey,
            `This issue has been closed. The linked support ticket (ID: ${id}) was deleted by "${deletedBy}".`,
          );
          jiraCommented = true;
        } catch (err) {
          jiraError = err instanceof Error ? err.message : String(err);
          this.logger.error(
            `Failed to comment on Jira issue ${existing.jiraIssueKey} for ticket ${id}: ${jiraError}`,
            err instanceof Error ? err.stack : undefined,
            'TicketsService',
          );
        }
      }
    }

    await this.prisma.ticket.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: now(),
        deletedBy,
        isActive: false,
      },
    });

    await this.auditService.log({
      entityType: 'Ticket',
      entityId: id,
      action: AuditAction.DELETED,
      createdBy: deletedBy,
      metadata: {
        softDelete: true,
        jiraIssueKey: existing.jiraIssueKey,
        jiraCommented,
        ...(jiraError && { jiraError }),
      },
    });
  }

  /**
   * Re-triggers AI classification for an existing ticket.
   * Upserts the AiClassification record and writes a RETAGGED audit log.
   */
  async retag(id: string): Promise<TicketEntity> {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id, isDeleted: false },
      include: { classifications: { where: { isLatest: true } } },
    });
    if (!ticket) throw new TicketNotFoundException(id);

    const result = await this.taggingService.classifyTicket({
      id: ticket.id,
      title: ticket.title,
      description: ticket.description,
    });

    if (!result) {
      this.logger.warn(`Retag failed for ticket ${id}`, 'TicketsService');
      return toEntity(ticket, ticket.classifications.length > 0);
    }

    const classification = await this.taggingService.saveClassification(
      id,
      result,
      ClassifiedBy.MANUAL,
      'system',
    );

    await this.auditService.log({
      entityType: 'AiClassification',
      entityId: classification.id,
      action: AuditAction.RETAGGED,
      createdBy: 'system',
      metadata: {
        ticketId: id,
        category: result.category,
        priority: result.priority,
        confidence: result.confidence,
      },
    });

    return toEntity({ ...ticket, classifications: [classification] }, true);
  }

  /**
   * Returns only the latest AI classification for a ticket.
   * Throws TicketNotFoundException if the ticket does not exist or is soft-deleted.
   */
  async getTag(id: string): Promise<AiClassification | null> {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id, isDeleted: false },
      include: { classifications: { where: { isLatest: true }, take: 1 } },
    });
    if (!ticket) throw new TicketNotFoundException(id);
    return ticket.classifications[0] ?? null;
  }

  /**
   * Returns all AiClassification rows for a ticket ordered by createdAt DESC.
   * Throws TicketNotFoundException if the ticket does not exist or is soft-deleted.
   */
  async getTagHistory(id: string): Promise<AiClassification[]> {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id, isDeleted: false },
    });
    if (!ticket) throw new TicketNotFoundException(id);

    return this.prisma.aiClassification.findMany({
      where: { ticketId: id },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Returns the Jira issue linked to a ticket.
   * Throws TicketNotFoundException if ticket doesn't exist or is soft-deleted.
   * Returns null (not 404) if ticket exists but has no linked Jira issue;
   * the controller maps null → 404.
   */
  async getJira(id: string): Promise<{ ticketId: string; jiraIssueKey: string; jiraIssueUrl: string } | null> {
    const ticket = await this.prisma.ticket.findFirst({
      where: { id, isDeleted: false },
      select: { id: true, jiraIssueKey: true, jiraIssueUrl: true, jiraCreatedAt: true },
    });
    if (!ticket) throw new TicketNotFoundException(id);
    if (!ticket.jiraIssueKey || !ticket.jiraIssueUrl) return null;

    return {
      ticketId: ticket.id,
      jiraIssueKey: ticket.jiraIssueKey,
      jiraIssueUrl: ticket.jiraIssueUrl,
    };
  }

  // ── Private helpers ──────────────────────────────────────────────────────────

  /**
   * Attempts to create a Jira issue for the given ticket.
   * NEVER throws — any failure is caught, logged, and audited.
   * Returns the updated TicketWithClassification (with jira fields set on success).
   */
  private async triggerJiraIssue(
    ticket: TicketWithClassification,
    category: string,
    priority: string,
  ): Promise<TicketWithClassification> {
    const jiraConfig = this.configService.get<AppConfig['jira']>('jira')!;
    if (!jiraConfig.enabled) return ticket;

    try {
      const result = await this.jiraService.createIssue({
        ticketId: ticket.id,
        title: ticket.title,
        description: ticket.description,
        priority,
        customerName: ticket.customerName ?? '',
        customerEmail: ticket.customerEmail,
      });

      const jiraCreatedAt = now();

      // Persist jira fields on the ticket row
      await this.prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          jiraIssueKey: result.issueKey,
          jiraIssueUrl: result.issueUrl,
          jiraCreatedAt,
        },
      });

      await this.auditService.log({
        entityType: 'Ticket',
        entityId: ticket.id,
        action: AuditAction.JIRA_ISSUE_CREATED,
        createdBy: 'system',
        metadata: { ticketId: ticket.id, jiraIssueKey: result.issueKey },
      });

      return {
        ...ticket,
        jiraIssueKey: result.issueKey,
        jiraIssueUrl: result.issueUrl,
        jiraCreatedAt,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);

      this.logger.error(
        `Jira issue creation failed for ticket ${ticket.id}: ${message}`,
        err instanceof Error ? err.stack : undefined,
        'TicketsService',
      );

      await this.auditService.log({
        entityType: 'Ticket',
        entityId: ticket.id,
        action: AuditAction.JIRA_ISSUE_FAILED,
        createdBy: 'system',
        metadata: { ticketId: ticket.id, error: message },
      });

      // Return ticket unchanged — Jira failure must not break ticket creation
      return ticket;
    }
  }
}
