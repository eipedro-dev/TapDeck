import type { LabelColor } from "@tapdeck/shared";
import { Label } from "@/components/ui/label";
import {
  hasLowLabelContrast,
  LABEL_COLORS,
  resolveLabelColor,
  type Appearance,
} from "@/lib/appearance";
import { cn } from "@/lib/utils";

const OPTIONS: ReadonlyArray<{ value: LabelColor; label: string }> = [
  { value: "black", label: "Preto" },
  { value: "white", label: "Branco" },
];

export function LabelColorPicker({
  item,
  onChange,
}: {
  item: Appearance;
  onChange: (labelColor: LabelColor) => void;
}) {
  const current = resolveLabelColor(item);
  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Cor do nome</Label>
      <div role="group" aria-label="Cor do nome do botão" className="grid grid-cols-2 gap-2">
        {OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={current === option.value}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg border border-input bg-background text-xs text-muted-foreground transition hover:border-muted-foreground hover:text-foreground",
              current === option.value && "border-primary bg-orange-soft text-foreground",
            )}
          >
            <span
              aria-hidden="true"
              className="h-3.5 w-3.5 rounded-full border border-border"
              style={{ backgroundColor: LABEL_COLORS[option.value] }}
            />
            {option.label}
          </button>
        ))}
      </div>
      {hasLowLabelContrast(item) && (
        <p role="status" className="text-[10px] leading-relaxed text-warning">
          Contraste baixo com este fundo. Experimente a outra cor para o nome ficar legível.
        </p>
      )}
    </div>
  );
}
