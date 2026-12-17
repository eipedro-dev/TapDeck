import { Controller, Get, Ip } from '@nestjs/common';
import { Access } from '../common/access';

@Controller('health')
export class HealthController {
  /**
   * Pública de propósito: a hospedagem e o celular só querem saber se a nuvem está no ar. O `ip` é o
   * de quem pergunta, como a nuvem o vê: com ele, `scripts/check-cloud.mjs` confere se os limites
   * por IP contam a pessoa certa.
   */
  @Get()
  @Access('public')
  check(@Ip() ip: string) {
    return { ok: true, ip };
  }
}
