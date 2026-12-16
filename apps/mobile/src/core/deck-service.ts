import type { TapdeckApi, TapdeckRealtime } from '@tapdeck/shared';
import type { ImageSourcePropType } from 'react-native';

/**
 * Tudo que as telas sabem sobre o PC. `app/_layout.tsx` escolhe entre o serviço real
 * (Socket.IO) e o mock.
 */
export interface DeckService extends Pick<TapdeckApi, 'getLayout'>, TapdeckRealtime {
  /** Simulado, sem PC nem câmera: libera o código de 6 números no lugar do QR. */
  readonly demo: boolean;
  /** Nome do PC pareado, ou `null` se ainda não há pareamento. */
  getServerName(): string | null;
  /** Pareia com o conteúdo do QR Code e começa a conectar. Rejeita com `PairingError`. */
  pair(code: string): Promise<void>;
  forget(): void;
  getImageSource(assetId: string): ImageSourcePropType | undefined;
}

export const PAIRING_ERROR_CODES = [
  'PAIRING_INVALID',
  'PAIRING_EXPIRED',
  'PROTOCOL_MISMATCH',
  'RATE_LIMITED',
  'UNREACHABLE',
] as const;
export type PairingErrorCode = (typeof PAIRING_ERROR_CODES)[number];

export class PairingError extends Error {
  constructor(readonly code: PairingErrorCode) {
    super(code);
    this.name = 'PairingError';
  }
}
