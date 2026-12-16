import {
  BRAND_ICON_KEYS,
  BRAND_ICON_NAMES,
  GLYPH_ICON_KEYS,
  LOGO_BUTTON_COLOR,
  type IconKey,
  type IconRef,
  type UpdateButtonInput,
} from "@tapdeck/shared";
import { ICON_LABELS } from "@/i18n/pt-br";
import { strings } from "@/i18n/pt-br-screens";
import { cn } from "@/lib/utils";
import { DeckIcon } from "./deck-icon";

interface IconPickerProps {
  icon: IconRef;
  onChange: (updates: Pick<UpdateButtonInput, "icon" | "color" | "gradient">) => void;
}

/** Logotipos e ícones. Um logotipo traz o fundo escuro, para as cores da marca aparecerem. */
export function IconPicker({ icon, onChange }: IconPickerProps) {
  const option = (key: IconKey, label: string, updates: UpdateButtonInput = {}) => {
    const selected = icon.kind === "builtin" && icon.key === key;
    const next: IconRef = { kind: "builtin", key };
    return (
      <button
        key={key}
        type="button"
        title={label}
        aria-label={label}
        aria-pressed={selected}
        onClick={() => onChange({ ...updates, icon: next })}
        className={cn(
          "grid aspect-square cursor-pointer place-items-center rounded-lg border border-input bg-background text-muted-foreground transition hover:border-muted-foreground hover:text-foreground",
          selected && "border-primary bg-orange-soft text-primary",
        )}
      >
        <DeckIcon icon={next} className="h-4 w-4" />
      </button>
    );
  };

  return (
    <div className="max-h-52 space-y-3 overflow-y-auto pr-1">
      <IconGroup title={strings.button.brands}>
        {BRAND_ICON_KEYS.map((key) =>
          option(key, strings.button.selectBrand(BRAND_ICON_NAMES[key]), {
            color: LOGO_BUTTON_COLOR,
            gradient: false,
          }),
        )}
      </IconGroup>
      <IconGroup title={strings.button.glyphs}>
        {GLYPH_ICON_KEYS.map((key) => option(key, strings.button.selectGlyph(ICON_LABELS[key])))}
      </IconGroup>
    </div>
  );
}

function IconGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={title}>
      <p className="mb-1.5 text-[10px] text-muted-foreground/70">{title}</p>
      <div className="grid grid-cols-7 gap-1.5">{children}</div>
    </div>
  );
}
