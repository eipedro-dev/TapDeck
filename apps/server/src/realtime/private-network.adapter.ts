import { IoAdapter } from '@nestjs/platform-socket.io';
import type { ServerOptions } from 'socket.io';
import { isPrivateAddress } from '../common/private-network';

/** O Socket.IO atende antes dos middlewares do Nest, então precisa do próprio filtro de IP. */
export class PrivateNetworkAdapter extends IoAdapter {
  override createIOServer(port: number, options?: ServerOptions) {
    return super.createIOServer(port, {
      ...options,
      allowRequest: (req, callback) =>
        callback(null, isPrivateAddress(req.socket.remoteAddress)),
    } as ServerOptions);
  }
}
