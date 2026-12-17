import { IoAdapter } from '@nestjs/platform-socket.io';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { ServerOptions } from 'socket.io';
import type { AppConfig } from '../config/config';
import { isSameOrigin } from './same-origin';

const MAX_MESSAGE_BYTES = 64 * 1024;

/**
 * O Socket.IO atende antes dos middlewares do Nest, então confere a origem por conta própria. Sem
 * isto, outro site aberto no navegador usaria a sessão da pessoa.
 */
export class CloudIoAdapter extends IoAdapter {
  constructor(
    app: NestExpressApplication,
    private readonly config: AppConfig,
  ) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions) {
    return super.createIOServer(port, {
      ...options,
      maxHttpBufferSize: MAX_MESSAGE_BYTES,
      allowRequest: (req, callback) =>
        callback(null, isSameOrigin(req, this.config)),
    } as ServerOptions);
  }
}
