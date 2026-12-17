import { BACKUP_VERSION, DeckBackup } from "@tapdeck/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { toast } from "sonner";
import { KEYS } from "@/api/queries";
import { useServices } from "@/api/services";
import { Button } from "@/components/ui/button";
import { strings } from "@/i18n/pt-br-screens";
import { errorMessage } from "@/lib/error-message";
import { BookOpen, Download } from "@/lib/icons";
import { useDeck } from "@/state/deck-context";
import { ConfirmDialog } from "./confirm-dialog";
import { SettingsRow } from "./settings-section";

const texts = strings.backup;

export function ExportDeckRow() {
  const { pages, library, customButtons } = useDeck();

  const exportBackup = () => {
    const favorites = library.filter((item) => item.favorite).map((item) => item.key);
    const backup: DeckBackup = { version: BACKUP_VERSION, pages, customButtons, favorites };
    downloadJson("tapdeck-backup.json", backup);
    toast.success(texts.exported, { description: texts.exportedHelp });
  };

  return (
    <SettingsRow
      icon={Download}
      title={texts.exportTitle}
      description={texts.exportHelp}
      action={
        <Button
          variant="outline"
          onClick={exportBackup}
          className="shrink-0 border-input bg-transparent"
        >
          <Download /> {texts.export}
        </Button>
      }
    />
  );
}

export function ImportDeckRow() {
  const { api } = useServices();
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);

  const importBackup = async (file: File) => {
    const backup = DeckBackup.safeParse(await readJson(file));
    if (!backup.success) {
      toast.error(texts.invalid);
      return;
    }
    try {
      const layout = await api.importDeck(backup.data);
      queryClient.setQueryData(KEYS.layout, layout);
      toast.success(texts.imported, { description: texts.importedHelp(layout.pages.length) });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      void queryClient.invalidateQueries({ queryKey: KEYS.library });
    }
  };

  return (
    <SettingsRow
      icon={BookOpen}
      title={texts.importTitle}
      description={texts.importHelp}
      action={
        <>
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            aria-label={texts.importTitle}
            className="hidden"
            onChange={({ target }) => {
              const file = target.files?.[0];
              // Limpo, o mesmo arquivo pode ser escolhido de novo.
              target.value = "";
              if (file) void importBackup(file);
            }}
          />
          <ConfirmDialog
            trigger={
              <Button variant="outline" className="shrink-0 border-input bg-transparent">
                {texts.import}
              </Button>
            }
            title={texts.confirmTitle}
            description={texts.confirmHelp}
            confirmLabel={texts.choose}
            onConfirm={() => input.current?.click()}
          />
        </>
      }
    />
  );
}

/** `undefined` se não for JSON: quem diz se é um backup é o contrato. */
async function readJson(file: File): Promise<unknown> {
  try {
    return JSON.parse(await file.text());
  } catch {
    return undefined;
  }
}

function downloadJson(name: string, content: object) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(content, null, 2)], { type: "application/json" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
