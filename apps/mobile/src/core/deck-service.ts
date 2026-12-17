import type {
  Account,
  ButtonPressResult,
  Layout,
  LoginInput,
  Pc,
  TapdeckApi,
  Unsubscribe,
} from '@tapdeck/shared';
import type { ImageSourcePropType } from 'react-native';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'offline';

/** Por que o PC não conecta, para a tela dizer o que fazer. */
export type ConnectionIssue = 'UNREACHABLE' | 'UNAUTHORIZED' | 'PROTOCOL_MISMATCH';

export type AccountSummary = Pick<Account, 'name' | 'email'>;
export type ChosenPc = Pick<Pc, 'id' | 'name'>;

/**
 * Tudo que as telas sabem sobre a conta e o PC. `app/_layout.tsx` escolhe entre o serviço real
 * e o mock.
 */
export interface DeckService extends Pick<TapdeckApi, 'getLayout' | 'listPcs'> {
  /** Simulado, sem internet, PC nem câmera. */
  readonly demo: boolean;
  /** Avisa quando a conta, o PC escolhido ou a conexão mudam. */
  onChange(listener: () => void): Unsubscribe;
  onLayoutChanged(listener: () => void): Unsubscribe;

  /** `null` enquanto ninguém entrou. */
  getAccount(): AccountSummary | null;
  /** Como `loginWithQr` e `listPcs`, recusa com `CloudError`. */
  login(input: LoginInput): Promise<void>;
  /** Entra com o conteúdo do QR mostrado na web. */
  loginWithQr(content: string): Promise<void>;
  /** Sai na hora, mesmo sem internet. */
  logout(): void;

  getPc(): ChosenPc | null;
  choosePc(pc: Pc): void;

  getStatus(): ConnectionStatus;
  getIssue(): ConnectionIssue | null;
  /** O que está ligado no PC, como o som mudo. Vazio sem conexão: ninguém sabe. */
  getActiveToggles(): readonly string[];
  connect(): void;
  disconnect(): void;
  /** Toque no botão. Resolve com a resposta do PC. */
  press(buttonId: string): Promise<ButtonPressResult>;

  /** Último deck recebido, para mostrar sem conexão. */
  getCachedLayout(): Promise<Layout | null>;
  getImageSource(assetId: string): ImageSourcePropType | undefined;
}
