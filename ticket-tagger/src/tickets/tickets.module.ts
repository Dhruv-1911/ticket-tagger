import { Module } from '@nestjs/common';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { TaggingModule } from '../tagging/tagging.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [TaggingModule, AuditModule],
  controllers: [TicketsController],
  providers: [TicketsService],
  exports: [TicketsService],
})
export class TicketsModule {}
