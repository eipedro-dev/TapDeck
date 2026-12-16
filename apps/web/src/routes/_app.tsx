import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/tapdeck/app-shell";
import { RequireAccount } from "@/components/tapdeck/require-account";
import { RealtimeProvider } from "@/state/cloud-status";
import { DeckProvider } from "@/state/deck-context";

/** A central: todas as telas que precisam da conta e do deck ficam em `routes/_app/`. */
export const Route = createFileRoute("/_app")({
  component: () => (
    <RequireAccount>
      <RealtimeProvider>
        <DeckProvider>
          <AppShell>
            <Outlet />
          </AppShell>
        </DeckProvider>
      </RealtimeProvider>
    </RequireAccount>
  ),
});
