import { IoAdapter } from '@nestjs/platform-socket.io';
import type { ServerOptions } from 'socket.io';
import { isTrustedRequest } from '../common/private-network';

/** O Socket.IO atende antes dos middlewares do Nest, então precisa do próprio filtro de rede. */
export class PrivateNetworkAdapter extends IoAdapter {
  override createIOServer(port: number, options?: ServerOptions) {
    return super.createIOServer(port, {
      ...options,
      allowRequest: (req, callback) => callback(null, isTrustedRequest(req)),
    } as ServerOptions);
  }
}
