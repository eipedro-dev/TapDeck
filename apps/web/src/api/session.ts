import { z } from "zod";
import { isUnauthorized } from "./api-error";
import { request } from "./request";

/** Troca o acesso vencido por um novo. `false`: a sessão acabou, e é preciso entrar de novo. */
export type RenewSession = () => Promise<boolean>;

export function createSessionRenewal(): RenewSession {
  let current: Promise<boolean> | undefined;

  const renew = async () => {
    try {
      await request("POST", "/auth/refresh", z.unknown());
      return true;
    } catch (error) {
      if (isUnauthorized(error)) return false;
      throw error;
    } finally {
      current = undefined;
    }
  };
  // Vários pedidos recusados ao mesmo tempo esperam a mesma troca.
  return () => (current ??= renew());
}
