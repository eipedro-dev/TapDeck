import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  // Sem guard de propósito: só diz que o servidor está no ar.
  @Get()
  check() {
    return { ok: true };
  }
}
