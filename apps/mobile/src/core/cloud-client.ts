import {
  ApiErrorBody,
  MobileSession,
  parseLoginQr,
  PcSchema,
  SessionTokens,
  type ErrorCode,
  type LoginInput,
  type MobileClaimInput,
  type MobileLoginInput,
  type Pc,
} from '@tapdeck/shared';
import Constants from 'expo-constants';
import { z } from 'zod';
import { fetchWithTimeout } from './http';
import { savedSession, type SavedSession } from './vault';

/** A hospedagem grátis dorme sem uso e leva cerca de um minuto para acordar. */
const WAKE_TIMEOUT_MS = 90_000;
/** Menor que a tolerância da nuvem para o mesmo refresh (30 s), para a segunda tentativa valer. */
const REQUEST_TIMEOUT_MS = 12_000;

export class CloudError extends Error {
  constructor(readonly code: ErrorCode | 'UNREACHABLE') {
    super(code);
    this.name = 'CloudError';
  }
}

export interface CloudClient {
  getSession(): SavedSession | null;
  login(input: LoginInput): Promise<void>;
  loginWithQr(content: string): Promise<void>;
  /** Apaga a sessão deste celular na hora e avisa a nuvem por trás. */
  logout(): void;
  listPcs(): Promise<Pc[]>;
}

/** Conta e sessão deste celular. `onSessionEnded`: a nuvem recusou, é preciso entrar de novo. */
export function createCloudClient(baseUrl: string, onSessionEnded: () => void): CloudClient {
  let session = savedSession.load();
  let accessToken: string | null = null;
  let refreshing: Promise<string> | null = null;

  const setSession = (next: SavedSession | null) => {
    session = next;
    savedSession.save(next);
  };

  const request = (path: string, init?: RequestInit, timeoutMs = REQUEST_TIMEOUT_MS) =>
    fetchWithTimeout(`${baseUrl}/api${path}`, timeoutMs, init).catch(() => {
      throw new CloudError('UNREACHABLE');
    });

  const post = async (path: string, body: object): Promise<unknown> =>
    readJson(
      await request(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    );

  const wake = () => request('/health', {}, WAKE_TIMEOUT_MS);

  const enter = async (path: string, input: MobileLoginInput | MobileClaimInput) => {
    await wake();
    const { account, device, ...tokens } = MobileSession.parse(await post(path, input));
    accessToken = tokens.accessToken;
    setSession({
      account: { name: account.name, email: account.email },
      refreshToken: tokens.refreshToken,
      deviceToken: device.token,
    });
  };

  /**
   * O refresh troca a cada uso, e usar um já trocado encerra a sessão. Por isso a nuvem é acordada
   * antes, e uma resposta perdida no caminho é pedida de novo logo em seguida.
   */
  const rotate = async (refreshToken: string): Promise<SessionTokens> => {
    await wake();
    const attempt = () => post('/auth/mobile/refresh', { refreshToken });
    const tokens = await attempt().catch((error: unknown) => {
      if (isCloudError(error, 'UNREACHABLE')) return attempt();
      throw error;
    });
    return SessionTokens.parse(tokens);
  };

  const refresh = async (): Promise<string> => {
    const current = session;
    if (!current) throw new CloudError('UNAUTHORIZED');
    try {
      const tokens = await rotate(current.refreshToken);
      // A pessoa pode ter saído enquanto a resposta vinha.
      if (session !== current) throw new CloudError('UNAUTHORIZED');
      setSession({ ...current, refreshToken: tokens.refreshToken });
      accessToken = tokens.accessToken;
      return accessToken;
    } catch (error) {
      if (session === current && isCloudError(error, 'UNAUTHORIZED')) {
        setSession(null);
        onSessionEnded();
      }
      throw error;
    }
  };
  /** Dois pedidos juntos usam a mesma troca. */
  const refreshOnce = () =>
    (refreshing ??= refresh().finally(() => {
      refreshing = null;
    }));

  /** Pedido com a conta. Se o acesso curto venceu, renova e tenta mais uma vez. */
  const authorized = async (path: string): Promise<unknown> => {
    const send = (token: string) =>
      request(path, { headers: { Authorization: `Bearer ${token}` } });
    const response = await send(accessToken ?? (await refreshOnce()));
    return readJson(response.status === 401 ? await send(await refreshOnce()) : response);
  };

  return {
    getSession: () => session,
    login: (input) => enter('/auth/mobile/login', { ...input, deviceName: deviceName() }),
    loginWithQr: async (content) => {
      const code = parseLoginQr(content.trim());
      if (!code) throw new CloudError('PAIRING_INVALID');
      await enter('/auth/mobile/claim', { code, deviceName: deviceName() });
    },
    logout: () => {
      const ending = session;
      setSession(null);
      accessToken = null;
      refreshing = null;
      if (!ending) return;
      rotate(ending.refreshToken)
        .then((tokens) =>
          request('/auth/logout', {
            method: 'POST',
            headers: { Authorization: `Bearer ${tokens.accessToken}` },
          }),
        )
        // Sem internet, o celular ainda pode ser removido pela web.
        .catch(() => {});
    },
    listPcs: async () => z.array(PcSchema).parse(await authorized('/pcs')),
  };
}

const isCloudError = (error: unknown, code: CloudError['code']) =>
  error instanceof CloudError && error.code === code;

const deviceName = () => (Constants.deviceName?.trim() || 'Celular').slice(0, 64);

async function readJson(response: Response): Promise<unknown> {
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body;
  const error = ApiErrorBody.safeParse(body);
  // Sem o corpo de erro do Tapdeck, quem respondeu foi a hospedagem, com a nuvem fora do ar.
  throw new CloudError(error.success ? error.data.code : 'UNREACHABLE');
}
