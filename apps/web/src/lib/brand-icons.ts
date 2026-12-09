/**
 * Logotipos de softwares e jogos usados pelos botões da biblioteca.
 * Os arquivos ficam em `public/assets/icons/<grupo>/<slug>.svg` (veja o README dessa pasta).
 */
export type BrandGroup = "apps" | "games";

export interface BrandIcon {
  group: BrandGroup;
  /** `true` enquanto o arquivo SVG ainda não existe: o botão usa um ícone genérico. */
  pending?: true;
}

export const BRAND_ICONS: Record<string, BrandIcon> = {
  googlechrome: { group: "apps" },
  spotify: { group: "apps" },
  notion: { group: "apps" },
  slack: { group: "apps" },
  discord: { group: "apps" },
  figma: { group: "apps" },
  whatsapp: { group: "apps" },
  twitch: { group: "apps" },
  youtube: { group: "apps" },
  obsstudio: { group: "apps" },
  visualstudiocode: { group: "apps" },
  github: { group: "apps" },
  docker: { group: "apps" },
  microsoftword: { group: "apps" },
  microsoftexcel: { group: "apps" },
  microsoftpowerpoint: { group: "apps" },
  steam: { group: "games" },
  epicgames: { group: "games" },
  valorant: { group: "games" },
};

export function isKnownBrand(brand: string | undefined): brand is string {
  return !!brand && Object.hasOwn(BRAND_ICONS, brand);
}

/** Caminho público do logotipo, ou `undefined` se a marca não existe ou ainda não tem arquivo. */
export function brandIconSrc(brand: string | undefined): string | undefined {
  if (!isKnownBrand(brand)) return undefined;
  const info = BRAND_ICONS[brand]!;
  if (info.pending) return undefined;
  return `/assets/icons/${info.group}/${brand}.svg`;
}
