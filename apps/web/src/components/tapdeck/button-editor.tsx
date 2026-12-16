import { DEFAULT_ICON_KEY, type Button as DeckItem } from "@tapdeck/shared";
import { useState } from "react";
import { toast } from "sonner";
import { useServices } from "@/api/services";
import { Button } from "@/components/ui/button";
import { ERROR_MESSAGES } from "@/i18n/pt-br";
import { strings } from "@/i18n/pt-br-screens";
import { errorMessage } from "@/lib/error-message";
import { Copy, Play, Trash2 } from "@/lib/icons";
import { useDeck } from "@/state/deck-context";
import { ButtonFields } from "./button-fields";
import { ConfirmDialog } from "./confirm-dialog";
import { DeckButton } from "./deck-button";
import { DeckIcon } from "./deck-icon";

interface ButtonEditorProps {
  item: DeckItem | null;
  onDuplicate: () => void;
  onRemove: () => void;
}

/** Painel de propriedades do botão selecionado. Cada mudança é salva sozinha. */
export function ButtonEditor({ item, onDuplicate, onRemove }: ButtonEditorProps) {
  const { updateDeckItem } = useDeck();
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
              <p className="mt-1 text-xs text-muted-foreground">
                As alterações aparecem imediatamente no dispositivo.
              </p>
            </div>
          </div>
          <ButtonFields
            key={item.id}
            item={item}
            onChange={(updates) => updateDeckItem(item.id, updates)}
          />
          <TestButton item={item} />
          <div className="mt-6 grid grid-cols-2 gap-2 border-t border-border pt-5">
            <Button
              variant="outline"
              size="sm"
              onClick={onDuplicate}
              className="border-input bg-transparent"
            >
              <Copy className="h-3.5 w-3.5" /> Duplicar
            </Button>
            <ConfirmDialog
              trigger={
                <Button
                  variant="outline"
                  size="sm"
                  className="border-destructive/25 bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remover
                </Button>
              }
              title={`Remover “${item.label}”?`}
              description="O botão sairá desta página. O modelo original continuará disponível na biblioteca."
              confirmLabel="Remover botão"
              onConfirm={onRemove}
            />
          </div>
        </div>
      ) : (
        <div className="grid place-items-center px-6 py-14 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl border border-dashed border-input bg-background">
            <DeckIcon
              icon={{ kind: "builtin", key: DEFAULT_ICON_KEY }}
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

/** "Testar agora": salva o que falta e pede ao servidor para executar a ação. */
function TestButton({ item }: { item: DeckItem }) {
  const { api } = useServices();
  const { saveDeckItem } = useDeck();
  const [testing, setTesting] = useState(false);

  const fail = (description: string) =>
    toast.error(strings.action.testFailed(item.label), { description });

  const test = async () => {
    setTesting(true);
    try {
      if (!(await saveDeckItem(item.id))) return;
      const result = await api.testButton(item.id);
      if (result.ok) toast.success(strings.action.testOk(item.label));
      else fail(ERROR_MESSAGES[result.errorCode ?? "ACTION_FAILED"]);
    } catch (error) {
      fail(errorMessage(error));
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="mt-5 space-y-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => void test()}
        disabled={testing}
        className="w-full border-input bg-transparent"
      >
        <Play className="h-3.5 w-3.5 text-primary" /> {strings.action.test}
      </Button>
      <p className="text-[10px] leading-relaxed text-muted-foreground/70">
        {strings.action.testHelp}
      </p>
    </div>
  );
}
