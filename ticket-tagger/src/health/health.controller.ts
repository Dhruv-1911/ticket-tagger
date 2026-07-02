import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Public } from '../common/decorators/api-key.decorator';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Service health check — DB connectivity and uptime' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  @ApiResponse({ status: 503, description: 'Service degraded — database unavailable' })
  async check(@Res() res: Response): Promise<void> {
    let dbStatus: 'connected' | 'disconnected' = 'connected';

    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      dbStatus = 'disconnected';
    }

    const isHealthy = dbStatus === 'connected';
    const statusCode = isHealthy ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE;

    res.status(statusCode).json({
      status: statusCode,
      message: isHealthy ? 'Service is healthy' : 'Database unavailable',
      data: {
        database: dbStatus,
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      },
      error: isHealthy ? '' : 'Service Unavailable',
    });
  }
}
