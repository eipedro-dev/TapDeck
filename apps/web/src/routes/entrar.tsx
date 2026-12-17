import { createFileRoute, Navigate } from "@tanstack/react-router";
import { RequireAccount } from "@/components/tapdeck/require-account";

export const Route = createFileRoute("/entrar")({
  head: () => ({ meta: [{ title: "Entrar — Tapdeck" }] }),
  component: () => (
    <RequireAccount>
      <Navigate to="/" replace />
    </RequireAccount>
  ),
});
