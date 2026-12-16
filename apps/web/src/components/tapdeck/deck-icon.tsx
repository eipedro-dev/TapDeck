import {
  BRAND_ICON_NAMES,
  DEFAULT_ICON_KEY,
  isBrandIconKey,
  isGlyphIconKey,
  type IconRef,
} from "@tapdeck/shared";
import { useState } from "react";
import { brandIconSrc } from "@/lib/brand-icons";
import { GLYPH_ICONS } from "@/lib/glyph-icons";
import { cn } from "@/lib/utils";

/**
 * Logotipos vêm de arquivos locais (`public/assets/icons`, veja brand-icons.ts); os demais ícones,
 * do Reicon. O traço é o original, sem `strokeWidth`, para ficar igual ao do celular. Se o arquivo
 * falhar ou a chave for desconhecida, usa o ícone padrão.
 */
export function DeckIcon({ icon, className }: { icon: IconRef; className?: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const key = icon.kind === "builtin" ? icon.key : DEFAULT_ICON_KEY;

  if (isBrandIconKey(key)) {
    const src = brandIconSrc(key);
    if (failedSrc !== src) {
      return (
        <img
          src={src}
          alt={`Logotipo ${BRAND_ICON_NAMES[key]}`}
          className={cn("h-7 w-7 object-contain", className)}
          loading="lazy"
          onError={() => setFailedSrc(src)}
        />
      );
    }
  }

  const Icon = GLYPH_ICONS[isGlyphIconKey(key) ? key : DEFAULT_ICON_KEY];
  return <Icon aria-hidden="true" className={cn("h-7 w-7", className)} />;
}
