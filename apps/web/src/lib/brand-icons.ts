import type { BrandIconKey } from "@tapdeck/shared";

/**
 * Logotipos dos botões. Os arquivos ficam em `public/assets/icons/<grupo>/<chave>.<svg|webp>` e
 * são a fonte também do celular: trocou algum? Rode `pnpm build:brand-icons`.
 */
export interface BrandIcon {
  group: "apps" | "games";
  /** Formato do arquivo. Sem valor, é SVG. */
  format?: "webp";
}

export const BRAND_ICONS: Record<BrandIconKey, BrandIcon> = {
  googlechrome: { group: "apps", format: "webp" },
  spotify: { group: "apps" },
  notion: { group: "apps" },
  slack: { group: "apps", format: "webp" },
  discord: { group: "apps" },
  figma: { group: "apps", format: "webp" },
  whatsapp: { group: "apps" },
  twitch: { group: "apps" },
  youtube: { group: "apps" },
  obsstudio: { group: "apps" },
  visualstudiocode: { group: "apps", format: "webp" },
  github: { group: "apps" },
  docker: { group: "apps" },
  microsoftword: { group: "apps", format: "webp" },
  microsoftexcel: { group: "apps", format: "webp" },
  microsoftpowerpoint: { group: "apps", format: "webp" },
  steam: { group: "games" },
  epicgames: { group: "games" },
  valorant: { group: "games", format: "webp" },
};

/** Caminho público do logotipo. */
export function brandIconSrc(key: BrandIconKey): string {
  const { group, format = "svg" } = BRAND_ICONS[key];
  return `/assets/icons/${group}/${key}.${format}`;
}
