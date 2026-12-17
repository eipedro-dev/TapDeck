import { Module } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module';
import { PcLinkService } from './pc-link.service';
import { PcRepository } from './pc.repository';
import { PcsController } from './pcs.controller';
import { PcsService } from './pcs.service';

@Module({
  imports: [AccountsModule],
  controllers: [PcsController],
  providers: [PcRepository, PcsService, PcLinkService],
  exports: [PcsService],
})
export class PcsModule {}
