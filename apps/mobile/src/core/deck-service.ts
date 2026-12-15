import type { ErrorCode, TapdeckApi, TapdeckRealtime } from '@tapdeck/shared';
import type { ImageSourcePropType } from 'react-native';

/**
 * Tudo que as telas sabem sobre o PC. Hoje só o mock implementa; o cliente Socket.IO
 * entra no lugar dele em `app/_layout.tsx`, sem mudar as telas.
 */
export interface DeckService extends Pick<TapdeckApi, 'getLayout'>, TapdeckRealtime {
  /** Nome do PC pareado, ou `null` se ainda não há pareamento. */
  getServerName(): string | null;
  /** Lê o QR Code e devolve o código de pareamento. */
  scanPairingCode(): Promise<string>;
  /** Pareia e começa a conectar. Rejeita com `PairingError`. */
  pair(code: string): Promise<void>;
  forget(): void;
  getImageSource(assetId: string): ImageSourcePropType | undefined;
}

type PairingErrorCode = Extract<ErrorCode, 'PAIRING_INVALID' | 'PAIRING_EXPIRED'>;

export class PairingError extends Error {
  constructor(readonly code: PairingErrorCode) {
    super(code);
    this.name = 'PairingError';
  }
}
