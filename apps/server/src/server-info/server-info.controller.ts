import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { PROTOCOL_VERSION, type ServerInfo } from '@tapdeck/shared';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { AdminGuard } from '../auth/admin.guard';
import { APP_CONFIG, type AppConfig, serverName } from '../config/config';
import { announcedHosts } from '../pairing/lan-address';

const { version } = JSON.parse(
  readFileSync(join(__dirname, '../../package.json'), 'utf8'),
) as { version: string };

@Controller('server-info')
@UseGuards(AdminGuard)
export class ServerInfoController {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  @Get()
  get(): ServerInfo {
    return {
      serverName: serverName(),
      version,
      protocolVersion: PROTOCOL_VERSION,
      port: this.config.port,
      host: announcedHosts(this.config)[0] ?? null,
    };
  }
}
