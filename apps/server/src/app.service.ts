import { Injectable } from '@nestjs/common';
import { PROTOCOL_VERSION } from '@tapdeck/shared';

@Injectable()
export class AppService {
  getInfo() {
    return { name: 'Tapdeck', protocolVersion: PROTOCOL_VERSION };
  }
}