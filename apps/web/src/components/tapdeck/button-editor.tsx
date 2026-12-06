import { Copy, Trash2 } from "lucide-react";
import type { DeckItem } from "@/lib/deck-data";
import { ACTION_TYPES, type ActionType } from "@/lib/deck-data";
import { cn } from "@/lib/utils";
import { DeckIcon, ICON_CHOICES } from "./deck-icon";
import { DeckButton } from "./deck-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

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

export function ButtonFields({
  item,
  onChange,
  idPrefix = "button",
}: {
  item: DeckItem;
  onChange: (updates: Partial<DeckItem>) => void;
  idPrefix?: string;
}) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-name`} className="text-xs text-muted-foreground">
          Nome do botão
        </Label>
        <Input
          id={`${idPrefix}-name`}
          value={item.name}
          onChange={(event) => onChange({ name: event.target.value })}
          maxLength={32}
          className="border-input bg-background"
        />
      </div>

      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Ícone</Label>
        <div className="grid grid-cols-7 gap-1.5">
          {ICON_CHOICES.map((icon) => (
            <button
              key={icon}
              type="button"
              aria-label={`Selecionar ícone ${icon}`}
              onClick={() => onChange({ icon, brand: undefined, gradient: false })}
              className={cn(
                "grid aspect-square cursor-pointer place-items-center rounded-lg border border-input bg-background text-muted-foreground transition hover:border-muted-foreground hover:text-foreground",
                item.icon === icon && !item.brand && "border-primary bg-orange-soft text-primary",
              )}
            >
              <DeckIcon item={{ ...item, icon, brand: undefined }} className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs text-muted-foreground">Cor de fundo</Label>
          <button
            type="button"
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
      </div>

      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Tipo de ação</Label>
        <Select
          value={item.actionType}
          onValueChange={(value) => onChange({ actionType: value as ActionType })}
        >
          <SelectTrigger className="border-input bg-background">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTION_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-action`} className="text-xs text-muted-foreground">
          Configuração da ação
        </Label>
        <Textarea
          id={`${idPrefix}-action`}
          value={item.actionConfig}
          onChange={(event) => onChange({ actionConfig: event.target.value })}
          rows={2}
          className="resize-none border-input bg-background font-mono text-xs"
        />
        <p className="text-[10px] leading-relaxed text-muted-foreground/70">
          Neste protótipo, a ação é simulada e nenhum comando é enviado ao Windows.
        </p>
      </div>
    </div>
  );
}

interface ButtonEditorProps {
  item: DeckItem | null;
  onChange: (updates: Partial<DeckItem>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}

export function ButtonEditor({ item, onChange, onDuplicate, onRemove }: ButtonEditorProps) {
  return (
    <aside className="surface-panel h-fit overflow-hidden xl:sticky xl:top-[97px]">
      <div className="border-b border-border px-5 py-4">
        <p className="tech-label text-muted-foreground">PROPRIEDADES</p>
        <h3 className="mt-1 text-sm font-medium">
          {item ? "Editar botão" : "Nenhum botão selecionado"}
        </h3>
      </div>
      {item ? (
        <div className="max-h-[calc(100vh-170px)] overflow-y-auto p-5">
          <div className="mb-6 flex items-center gap-4 rounded-xl border border-border bg-background/60 p-3">
            <DeckButton item={item} className="h-[82px] w-[82px] shrink-0" />
            <div className="min-w-0">
              <p className="tech-label text-[7px] text-muted-foreground">PRÉVIA AO VIVO</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                As alterações aparecem imediatamente no dispositivo.
              </p>
            </div>
          </div>
          <ButtonFields item={item} onChange={onChange} />
          <div className="mt-6 grid grid-cols-2 gap-2 border-t border-border pt-5">
            <Button
              variant="outline"
              size="sm"
              onClick={onDuplicate}
              className="border-input bg-transparent"
            >
              <Copy className="h-3.5 w-3.5" /> Duplicar
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-destructive/25 bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remover
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="border-border bg-popover">
                <AlertDialogHeader>
                  <AlertDialogTitle>Remover “{item.name}”?</AlertDialogTitle>
                  <AlertDialogDescription>
                    O botão sairá desta página. O modelo original continuará disponível na
                    biblioteca.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="border-input bg-transparent">
                    Cancelar
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={onRemove}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Remover botão
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      ) : (
        <div className="grid place-items-center px-6 py-14 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl border border-dashed border-input bg-background">
            <DeckIcon
              item={{ icon: "AppWindow", name: "Botão" }}
              className="h-6 w-6 text-muted-foreground"
            />
          </div>
          <p className="mt-4 text-sm font-medium">Selecione um botão</p>
          <p className="mt-2 max-w-[210px] text-xs leading-relaxed text-muted-foreground">
            Clique em qualquer botão do dispositivo para editar nome, aparência e ação.
          </p>
        </div>
      )}
    </aside>
  );
}
