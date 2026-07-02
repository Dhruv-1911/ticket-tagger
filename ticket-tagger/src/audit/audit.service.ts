import { Injectable } from '@nestjs/common';
import { AuditAction, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppLogger } from '../logger/logger.service';

export interface AuditLogParams {
  entityType: string;
  entityId: string;
  action: AuditAction;
  createdBy: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly logger: AppLogger,
  ) {}

  /**
   * Writes an audit log entry for any entity action.
   * Fire-and-forget safe — errors are logged but never thrown.
   */
  async log(params: AuditLogParams): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          entityType: params.entityType,
          entityId: params.entityId,
          action: params.action,
          metadata: (params.metadata ?? {}) as Prisma.InputJsonValue,
          createdBy: params.createdBy,
          isActive: true,
          isDeleted: false,
        },
      });
    } catch (err) {
      this.logger.error(
        `Failed to write audit log for ${params.action} on ${params.entityType}:${params.entityId}`,
        err instanceof Error ? err.stack : String(err),
        'AuditService',
      );
    }
  }
}
