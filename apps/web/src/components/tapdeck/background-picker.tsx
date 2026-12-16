import type { UpdateButtonInput } from "@tapdeck/shared";
import { Label } from "@/components/ui/label";
import type { Appearance } from "@/lib/appearance";
import { cn } from "@/lib/utils";

const COLORS = [
  "#E85002",
  "#C10801",
  "#333333",
  "#646464",
  "#2457A7",
  "#167D6A",
  "#713E9D",
  "#B38B19",
];

interface BackgroundPickerProps {
  idPrefix: string;
  item: Appearance;
  /** Botões com logotipo oficial não mudam de fundo. */
  locked: boolean;
  onChange: (updates: Pick<UpdateButtonInput, "color" | "gradient">) => void;
}

export function BackgroundPicker({ idPrefix, item, locked, onChange }: BackgroundPickerProps) {
  return (
    <>
      <fieldset
        aria-describedby={locked ? `${idPrefix}-bg-locked` : undefined}
        className={cn("m-0 min-w-0 space-y-2 border-0 p-0", locked && "opacity-50")}
      >
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">Cor de fundo</Label>
          <button
            type="button"
            disabled={locked}
            onClick={() => onChange({ gradient: !item.gradient })}
            className="text-[10px] text-primary hover:underline"
          >
            {item.gradient ? "Usar cor sólida" : "Usar gradiente oficial"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              disabled={locked}
              aria-label={`Selecionar cor ${color}`}
              onClick={() => onChange({ color, gradient: false })}
              className={cn(
                "h-7 w-7 cursor-pointer rounded-lg border border-border transition hover:scale-110",
                item.color === color &&
                  !item.gradient &&
                  "ring-2 ring-primary ring-offset-2 ring-offset-surface",
              )}
              style={{ backgroundColor: color }}
            />
          ))}
          <label
            className="relative h-7 w-7 cursor-pointer overflow-hidden rounded-lg border border-dashed border-muted-foreground"
            title="Escolher outra cor"
          >
            <input
              type="color"
              disabled={locked}
              value={item.color}
              onChange={(event) => onChange({ color: event.target.value, gradient: false })}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              aria-label="Cor personalizada"
            />
            <span className="grid h-full w-full place-items-center text-sm text-muted-foreground">
              +
            </span>
          </label>
        </div>
      </fieldset>
      {locked && (
        <p
          id={`${idPrefix}-bg-locked`}
          className="-mt-3 text-[10px] leading-relaxed text-muted-foreground/70"
        >
          Fundo fixo: preserva a identidade visual do logotipo oficial deste botão.
        </p>
      )}
    </>
  );
}
