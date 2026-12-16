import type { ErrorCode } from '@tapdeck/shared';

/** Erro do middleware do Socket.IO: o cliente recebe o código em `error.data`. */
export const refusal = (code: ErrorCode) =>
  Object.assign(new Error(code), { data: { code } });
