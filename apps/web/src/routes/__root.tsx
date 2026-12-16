import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { ServicesProvider, type Services } from "@/api/services";
import { AppShell } from "@/components/tapdeck/app-shell";
import { AuthGate } from "@/components/tapdeck/auth-gate";
import { Toaster } from "@/components/ui/sonner";
import { DeckProvider } from "@/state/deck-context";
import { RealtimeProvider } from "@/state/server-status";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="tech-label text-primary">ERRO 404</p>
        <h1 className="mt-4 text-3xl font-medium tracking-tight">Esta página saiu do Deck.</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          O endereço não existe ou foi movido. Volte para a central de controle.
        </p>
        <Link
          to="/"
          className="mt-7 inline-flex rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Não foi possível abrir o Tapdeck</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Tente carregar novamente. O seu Deck continua salvo no PC.
        </p>
        {import.meta.env.DEV && (
          <pre className="mt-4 max-h-40 overflow-auto whitespace-pre-wrap rounded-md bg-black/40 p-3 text-left text-xs">
            {error instanceof Error ? error.message : String(error)}
          </pre>
        )}
        <button
          onClick={() => {
            router.invalidate();
            reset();
          }}
          className="mt-6 rounded-lg bg-primary px-5 py-2.5 text-sm text-primary-foreground"
        >
          Tentar novamente
        </button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient; services: Services }>()(
  {
    head: () => ({
      meta: [
        { title: "Tapdeck — Central de controle" },
        {
          name: "description",
          content: "Configure seu Celular como um Stream Deck para Windows.",
        },
        { name: "author", content: "Tapdeck" },
        { property: "og:title", content: "Tapdeck — Central de controle" },
        {
          property: "og:description",
          content: "Seu computador, seus atalhos, um toque de distância.",
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    }),
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  },
);

function RootComponent() {
  const { queryClient, services } = Route.useRouteContext();
  return (
    <ServicesProvider services={services}>
      <QueryClientProvider client={queryClient}>
        <HeadContent />
        <AuthGate>
          <RealtimeProvider>
            <DeckProvider>
              <AppShell>
                <Outlet />
              </AppShell>
            </DeckProvider>
          </RealtimeProvider>
        </AuthGate>
        <Toaster position="bottom-right" />
      </QueryClientProvider>
    </ServicesProvider>
  );
}
