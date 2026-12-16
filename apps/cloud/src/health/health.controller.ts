import { Controller, Get } from '@nestjs/common';
import { Access } from '../common/access';

@Controller('health')
export class HealthController {
  // Pública de propósito: só diz que a nuvem está no ar. A hospedagem e o celular usam.
  @Get()
  @Access('public')
  check() {
    return { ok: true };
  }
}
