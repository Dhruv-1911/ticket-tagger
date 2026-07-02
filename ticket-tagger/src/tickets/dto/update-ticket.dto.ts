import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { TicketStatus } from '@prisma/client';

export class UpdateTicketDto {
  @ApiPropertyOptional({ example: 'Updated title', maxLength: 255 })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string;

  @ApiPropertyOptional({ example: 'Updated description of the issue.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: TicketStatus, example: TicketStatus.IN_PROGRESS })
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @ApiPropertyOptional({
    example: 'agent-007',
    maxLength: 40,
    description: 'Identifier of who is updating this ticket. Defaults to "system".',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  updatedBy?: string;
}
