import { useEffect, type ReactNode } from "react";
import { useAuthState } from "@/api/queries";
import { strings } from "@/i18n/pt-br-screens";
import { FullScreenMessage, LoadingScreen } from "./full-screen-message";
import { LoginPinForm, SetupPinForm } from "./pin-forms";

const RETRY_MS = 3_000;

/** Só mostra a central a quem entrou com o PIN. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { data, isError, refetch } = useAuthState();
  const unreachable = !data && isError;

  useEffect(() => {
    if (!unreachable) return;
    const timer = window.setInterval(() => void refetch(), RETRY_MS);
    return () => window.clearInterval(timer);
  }, [unreachable, refetch]);

  if (unreachable) {
    return (
      <FullScreenMessage
        title={strings.auth.unreachableTitle}
        description={strings.auth.unreachableHelp}
        onRetry={() => void refetch()}
      />
    );
  }
  if (!data) return <LoadingScreen />;
  if (data.authenticated) return children;
  return data.configured ? (
    <FullScreenMessage title={strings.auth.loginTitle} description={strings.auth.loginHelp}>
      <LoginPinForm />
    </FullScreenMessage>
  ) : (
    <FullScreenMessage title={strings.auth.setupTitle} description={strings.auth.setupHelp}>
      <SetupPinForm />
    </FullScreenMessage>
  );
}
