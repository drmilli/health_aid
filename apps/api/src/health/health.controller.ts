import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { DatabaseService } from '../database/database.service';
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly database: DatabaseService) {}
  @Public()
  @Get('live')
  @ApiOperation({ summary: 'Process liveness (does not assert database readiness)' })
  live(): { status: string } { return { status: 'ok' }; }
  @Public()
  @Get('ready')
  @ApiOperation({ summary: 'Database connectivity readiness; not a full launch-readiness check' })
  async ready(): Promise<{ status: string }> {
    if (!await this.database.isReady()) throw new ServiceUnavailableException();
    return { status: 'ready' };
  }
}
