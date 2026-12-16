import {
  DEFAULT_ICON_KEY,
  type CreateLibraryItemInput,
  type LibraryItem,
  type UpdateButtonInput,
} from "@tapdeck/shared";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buttonBackground, LABEL_COLORS, resolveLabelColor } from "@/lib/appearance";
import { applyUpdates } from "@/lib/layout-edits";
import { ButtonFields } from "./button-fields";
import { DeckIcon } from "./deck-icon";

const DESCRIPTION_LIMIT = 80;

const BLANK: CreateLibraryItemInput = {
  name: "Novo botão",
  description: "Minha ação personalizada",
  category: "tools",
  icon: { kind: "builtin", key: DEFAULT_ICON_KEY },
  color: "#E85002",
  gradient: false,
  action: { type: "hotkey", keys: ["Ctrl", "Alt", "P"] },
};

/** Só o que dá para editar: a chave e o favorito continuam no servidor. */
function toDraft({ action, key, template, custom, favorite, ...item }: LibraryItem) {
  return { ...item, action: action ?? BLANK.action };
}

interface CustomButtonDialogProps {
  /** O botão em edição, ou `null` para criar um. */
  item: LibraryItem | null;
  /** `false` se o servidor recusou: a janela continua aberta, com o que foi preenchido. */
  onSave: (input: CreateLibraryItemInput) => Promise<boolean>;
  onClose: () => void;
}

export function CustomButtonDialog({ item, onSave, onClose }: CustomButtonDialogProps) {
  const [draft, setDraft] = useState<CreateLibraryItemInput>(item ? toDraft(item) : BLANK);
  const [valid, setValid] = useState(true);
  const [saving, setSaving] = useState(false);
  const { name, ...appearance } = draft;
  const labelColor = resolveLabelColor(draft);

  const update = ({ label, ...updates }: UpdateButtonInput) =>
    setDraft((current) => applyUpdates(current, label ? { ...updates, name: label } : updates));

  const save = async () => {
    setSaving(true);
    const saved = await onSave({ ...draft, description: draft.description.trim() });
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[88vh] max-w-2xl flex-col overflow-hidden border-border bg-popover p-0">
        <DialogHeader className="border-b border-border p-6">
          <DialogTitle>
            {item ? "Editar botão personalizado" : "Criar botão personalizado"}
          </DialogTitle>
          <DialogDescription>
            {item
              ? "As mudanças valem para os próximos que você adicionar. Os que já estão no Deck não mudam."
              : "Defina a aparência e o comportamento do seu novo atalho."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid flex-1 gap-6 overflow-y-auto p-6 sm:grid-cols-[150px_1fr]">
          <div>
            <p className="tech-label mb-3 text-muted-foreground">PRÉVIA</p>
            <div
              className="sticky top-0 grid aspect-square w-full place-items-center rounded-2xl border border-border"
              style={{ background: buttonBackground(draft) }}
            >
              <div className="flex flex-col items-center gap-3">
                <DeckIcon icon={draft.icon} className="h-9 w-9" />
                <span
                  data-label-color={labelColor}
                  style={{ color: LABEL_COLORS[labelColor] }}
                  className="max-w-[120px] break-words text-center text-xs font-medium"
                >
                  {name}
                </span>
              </div>
            </div>
          </div>
          <div>
            <div className="mb-5 space-y-2">
              <Label htmlFor="custom-description" className="text-xs text-muted-foreground">
                Descrição
              </Label>
              <Input
                id="custom-description"
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                className="border-input bg-background"
                maxLength={DESCRIPTION_LIMIT}
              />
            </div>
            <ButtonFields
              item={{ ...appearance, label: name }}
              onChange={update}
              onValidity={setValid}
              idPrefix="custom"
            />
          </div>
        </div>
        <DialogFooter className="border-t border-border p-4">
          <Button variant="outline" onClick={onClose} className="border-input bg-transparent">
            Cancelar
          </Button>
          <Button onClick={() => void save()} disabled={!valid || saving}>
            {item ? "Salvar alterações" : "Criar botão"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
