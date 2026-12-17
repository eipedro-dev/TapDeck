import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { strings } from "@/i18n/pt-br-screens";
import { TapdeckLogo } from "./logo";

/** Tela sem o menu: usada antes de a central poder abrir. */
export function FullScreenMessage({
  title,
  description,
  onRetry,
  children,
}: {
  title: string;
  description: string;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="surface-panel w-full max-w-md p-6 sm:p-8">
        <TapdeckLogo />
        <h1 className="mt-8 text-xl font-medium tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        {children}
        {onRetry && (
          <Button onClick={onRetry} className="mt-6">
            {strings.common.retry}
          </Button>
        )}
      </div>
    </main>
  );
}

export function LoadingScreen() {
  return (
    <main className="grid min-h-screen place-items-center bg-background">
      <div role="status" className="flex flex-col items-center gap-4">
        <TapdeckLogo />
        <p className="animate-pulse-soft text-xs text-muted-foreground">{strings.common.loading}</p>
      </div>
    </main>
  );
}
