import { Global, Module } from '@nestjs/common';
import { JiraService } from './jira.service';

/**
 * JiraModule is marked @Global so JiraService is injectable in any
 * feature module (e.g. TicketsModule) without needing to re-import here.
 * PrismaModule and LoggerModule are already global so no extra imports needed.
 */
@Global()
@Module({
  providers: [JiraService],
  exports: [JiraService],
})
export class JiraModule {}
