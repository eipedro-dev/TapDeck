import type { ComponentProps } from "react";
import { NameDialog } from "./name-dialog";

type PageNameDialogProps = Omit<
  ComponentProps<typeof NameDialog>,
  "label" | "submitLabel" | "placeholder" | "maxLength"
>;

export function PageNameDialog(props: PageNameDialogProps) {
  return (
    <NameDialog
      label="Nome da página"
      submitLabel="Salvar página"
      placeholder="Ex.: Reuniões"
      maxLength={28}
      {...props}
    />
  );
}
