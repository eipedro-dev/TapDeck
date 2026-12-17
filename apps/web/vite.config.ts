import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Em desenvolvimento, a web roda no Vite e os pedidos vão para a nuvem (`pnpm dev:cloud`). O `Host`
// original é mantido: ela confere se o pedido veio do mesmo endereço da página.
const cloud = `http://127.0.0.1:${process.env["TAPDECK_CLOUD_PORT"] ?? 3800}`;

export default defineConfig({
  server: {
    proxy: {
      "/api": { target: cloud, changeOrigin: false },
      "/socket.io": { target: cloud, changeOrigin: false, ws: true },
    },
  },
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom"],
  },
});
