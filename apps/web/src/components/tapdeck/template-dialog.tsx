import { ButtonBase, HttpUrl, type Action, type LibraryItem } from "@tapdeck/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { strings } from "@/i18n/pt-br-screens";
import { parseAppTarget } from "@/lib/app-target";
import { FormInput } from "./form-input";

const Label = z
  .string()
  .refine((text) => ButtonBase.shape.label.safeParse(text).success, strings.button.labelError);

const SCHEMAS = {
  app: z.object({
    label: Label,
    target: z.string().refine((text) => parseAppTarget(text) !== null, strings.action.appError),
  }),
  url: z.object({
    label: Label,
    target: z
      .string()
      .refine((text) => HttpUrl.safeParse(text.trim()).success, strings.action.urlError),
  }),
};

function toAction(kind: "app" | "url", text: string): Action | null {
  if (kind === "url") return { type: "open_url", url: text.trim() };
  const target = parseAppTarget(text);
  return target && { type: "open_app", target };
}

/** Pede o dado que falta em "Abrir aplicativo" e "Abrir site" antes de criar o botão. */
export function TemplateDialog({
  item,
  onSubmit,
  onCancel,
}: {
  item: LibraryItem;
  onSubmit: (button: { label: string; action: Action }) => void;
  onCancel: () => void;
}) {
  const kind = item.template ?? "app";
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(SCHEMAS[kind]),
    defaultValues: { label: item.name, target: "" },
  });

  const submit = handleSubmit(({ label, target }) => {
    const action = toAction(kind, target);
    if (action) onSubmit({ label: label.trim(), action });
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="border-border bg-popover">
        <DialogHeader>
          <DialogTitle>{strings.template[kind].title}</DialogTitle>
          <DialogDescription>{strings.template[kind].description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={(event) => void submit(event)} noValidate className="space-y-4 py-2">
          <FormInput
            id="template-target"
            label={kind === "app" ? strings.action.app : strings.action.url}
            help={kind === "app" ? strings.action.appHelp : strings.action.urlHelp}
            error={formState.errors.target?.message}
            placeholder={kind === "app" ? "chrome.exe" : "https://"}
            autoFocus
            className="font-mono text-xs"
            {...register("target")}
          />
          <FormInput
            id="template-label"
            label={strings.button.label}
            error={formState.errors.label?.message}
            maxLength={24}
            {...register("label")}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="border-input bg-transparent"
            >
              {strings.common.cancel}
            </Button>
            <Button type="submit">{strings.template.submit}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
