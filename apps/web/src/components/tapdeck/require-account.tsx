import { useEffect, type ReactNode } from "react";
import { useAccount } from "@/api/queries";
import { accountStrings } from "@/i18n/pt-br-account";
import { FullScreenMessage, LoadingScreen } from "./full-screen-message";
import { LoginScreen } from "./login-screen";

const RETRY_MS = 3_000;

/**
 * Só mostra a tela a quem entrou. A entrada aparece no mesmo endereço: depois dela, a pessoa já
 * está onde queria ir.
 */
export function RequireAccount({ children }: { children: ReactNode }) {
  const { data: account, isError, refetch } = useAccount();
  const unreachable = account === undefined && isError;

  useEffect(() => {
    if (!unreachable) return;
    const timer = window.setInterval(() => void refetch(), RETRY_MS);
    return () => window.clearInterval(timer);
  }, [unreachable, refetch]);

  if (unreachable) {
    const { title, help } = accountStrings.unreachable;
    return <FullScreenMessage title={title} description={help} onRetry={() => void refetch()} />;
  }
  if (account === undefined) return <LoadingScreen />;
  return account ? children : <LoginScreen />;
}
