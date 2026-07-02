import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AiClassification } from '@prisma/client';
import { TicketsService } from './tickets.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { QueryTicketsDto } from './dto/query-tickets.dto';
import {
  AiClassificationEntity,
  JiraInfoEntity,
  PaginatedTicketsEntity,
  TicketEntity,
} from './entities/ticket.entity';
import { PaginatedResponse } from '../common/decorators/paginated-response.decorator';

@ApiTags('Tickets')
@ApiBearerAuth('X-API-Key')
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a ticket and trigger AI classification' })
  @ApiResponse({ status: 201, type: TicketEntity, description: 'Ticket created with AI classification' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'Missing or invalid X-API-Key' })
  create(@Body() dto: CreateTicketDto): Promise<TicketEntity> {
    return this.ticketsService.create(dto);
  }

  @Get()
  @PaginatedResponse()
  @ApiOperation({ summary: 'List tickets with pagination, filters, search, and sort' })
  @ApiResponse({ status: 200, type: PaginatedTicketsEntity })
  findAll(@Query() query: QueryTicketsDto): Promise<PaginatedTicketsEntity> {
    return this.ticketsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single ticket with its AI classification' })
  @ApiParam({ name: 'id', description: 'Ticket UUID' })
  @ApiResponse({ status: 200, type: TicketEntity })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<TicketEntity> {
    return this.ticketsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a ticket (title, description, status)' })
  @ApiParam({ name: 'id', description: 'Ticket UUID' })
  @ApiResponse({ status: 200, type: TicketEntity })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTicketDto,
  ): Promise<TicketEntity> {
    return this.ticketsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft-delete a ticket (sets isDeleted=true, row is retained)' })
  @ApiParam({ name: 'id', description: 'Ticket UUID' })
  @ApiResponse({ status: 200, description: 'Ticket soft-deleted successfully' })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('deletedBy') deletedBy?: string,
  ): Promise<{ deleted: boolean }> {
    await this.ticketsService.remove(id, deletedBy ?? 'system');
    return { deleted: true };
  }

  @Post(':id/retag')
  @ApiOperation({ summary: 'Re-trigger AI classification for an existing ticket' })
  @ApiParam({ name: 'id', description: 'Ticket UUID' })
  @ApiResponse({ status: 200, type: TicketEntity, description: 'Ticket with updated classification' })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  retag(@Param('id', ParseUUIDPipe) id: string): Promise<TicketEntity> {
    return this.ticketsService.retag(id);
  }

  @Get(':id/tag')
  @ApiOperation({ summary: 'Get the current AI classification for a ticket' })
  @ApiParam({ name: 'id', description: 'Ticket UUID' })
  @ApiResponse({ status: 200, type: AiClassificationEntity, description: 'AI classification or null if not yet tagged' })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  getTag(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AiClassificationEntity | null> {
    return this.ticketsService.getTag(id) as Promise<AiClassificationEntity | null>;
  }

  @Get(':id/tag/history')
  @ApiOperation({ summary: 'Get the full classification history for a ticket (newest first)' })
  @ApiParam({ name: 'id', description: 'Ticket UUID' })
  @ApiResponse({ status: 200, type: [AiClassificationEntity], description: 'All classification rows ordered by createdAt DESC' })
  @ApiResponse({ status: 404, description: 'Ticket not found' })
  getTagHistory(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AiClassification[]> {
    return this.ticketsService.getTagHistory(id);
  }

  @Get(':id/jira')
  @ApiOperation({ summary: 'Get the Jira issue linked to a ticket' })
  @ApiParam({ name: 'id', description: 'Ticket UUID' })
  @ApiResponse({
    status: 200,
    type: JiraInfoEntity,
    description: 'Jira issue details for this ticket',
  })
  @ApiResponse({ status: 404, description: 'Ticket not found or no Jira issue linked' })
  async getJira(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ ticketId: string; jiraIssueKey: string; jiraIssueUrl: string }> {
    const result = await this.ticketsService.getJira(id);
    if (!result) throw new NotFoundException(`No Jira issue linked to ticket ${id}`);
    return result;
  }
}
