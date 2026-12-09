import { useState } from "react";
import { brandIconSrc } from "@/lib/brand-icons";
import { AppWindow, ICONS } from "@/lib/icons";
import type { DeckItem } from "@/lib/deck-data";
import { cn } from "@/lib/utils";

export { ICONS };

export const ICON_CHOICES = [
  "AppWindow",
  "AudioLines",
  "Camera",
  "CloudUpload",
  "Code2",
  "Copy",
  "ExternalLink",
  "Gamepad2",
  "Globe2",
  "LayoutGrid",
  "LockKeyhole",
  "MessageSquare",
  "Mic",
  "Music2",
  "Play",
  "Radio",
  "Rocket",
  "SquareTerminal",
  "TimerReset",
  "Video",
  "Volume2",
];

interface DeckIconProps {
  item: Pick<DeckItem, "icon" | "brand" | "name">;
  className?: string;
}

/**
 * Logotipos de softwares e jogos vêm de arquivos locais (`public/assets/icons`, veja brand-icons.ts).
 * Sem o arquivo (ou se ele falhar ao carregar), usa o ícone genérico do Reicon.
 */
export function DeckIcon({ item, className }: DeckIconProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const Icon = ICONS[item.icon] ?? AppWindow;
  const src = brandIconSrc(item.brand);

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={`Logotipo ${item.name}`}
        className={cn("h-7 w-7 object-contain", className)}
        loading="lazy"
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return <Icon aria-hidden="true" className={cn("h-7 w-7", className)} strokeWidth={1.7} />;
}
