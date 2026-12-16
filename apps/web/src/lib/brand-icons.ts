/**
 * Logotipos de softwares e jogos usados pelos botões da biblioteca.
 * Os arquivos ficam em `public/assets/icons/<grupo>/<slug>.<svg|webp>`.
 */
export type BrandGroup = "apps" | "games";

export interface BrandIcon {
  group: BrandGroup;
  /** Formato do arquivo. Sem valor, é SVG. */
  format?: "webp";
  /** `true` enquanto o arquivo ainda não existe: o botão usa um ícone genérico. */
  pending?: true;
}

export const BRAND_ICONS: Record<string, BrandIcon> = {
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

export function isKnownBrand(brand: string | undefined): brand is string {
  return !!brand && Object.hasOwn(BRAND_ICONS, brand);
}

/** Caminho público do logotipo, ou `undefined` se a marca não existe ou ainda não tem arquivo. */
export function brandIconSrc(brand: string | undefined): string | undefined {
  if (!isKnownBrand(brand)) return undefined;
  const info = BRAND_ICONS[brand]!;
  if (info.pending) return undefined;
  return `/assets/icons/${info.group}/${brand}.${info.format ?? "svg"}`;
}
