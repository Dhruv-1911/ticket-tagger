import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateTicketDto {
  @ApiProperty({ example: 'Cannot login to my account', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title!: string;

  @ApiProperty({ example: 'I get a 401 error when I try to login with my credentials.' })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({ example: 'John Doe', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  customerName!: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  @IsEmail()
  customerEmail!: string;

  @ApiPropertyOptional({
    example: 'admin',
    maxLength: 40,
    description: 'Identifier of who is creating this ticket. Defaults to "system".',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  createdBy?: string;
}
