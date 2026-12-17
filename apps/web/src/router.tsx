import { createRouter, type RouterHistory } from "@tanstack/react-router";
import { createQueryClient, createServices, type Services } from "@/api/services";
import { routeTree } from "./routeTree.gen";

interface RouterOptions {
  /** Nos testes, uma versão em memória do servidor. */
  services?: Services;
  history?: RouterHistory;
}

export const getRouter = ({ services = createServices(), history }: RouterOptions = {}) =>
  createRouter({
    routeTree,
    context: { queryClient: createQueryClient(), services },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    ...(history && { history }),
  });
