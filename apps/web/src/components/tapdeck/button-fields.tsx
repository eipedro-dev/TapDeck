import { ButtonBase, type Button, type UpdateButtonInput } from "@tapdeck/shared";
import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { strings } from "@/i18n/pt-br-screens";
import { isBackgroundLocked } from "@/lib/appearance";
import { ActionEditor } from "./action-editor";
import { BackgroundPicker } from "./background-picker";
import { IconPicker } from "./icon-picker";
import { LabelColorPicker } from "./label-color-picker";
import { TextField } from "./text-field";

const LABEL_LIMIT = 24;

const parseLabel = (text: string): string | null =>
  ButtonBase.shape.label.safeParse(text).data ?? null;

/** O que dá para editar em um botão, no deck ou na biblioteca. */
export type EditableButton = Omit<Button, "id" | "pageId" | "row" | "col">;

interface ButtonFieldsProps {
  item: EditableButton;
  /** Só recebe valores que o contrato aceita. */
  onChange: (updates: UpdateButtonInput) => void;
  /** Avisa quando há algum campo pela metade. */
  onValidity?: (valid: boolean) => void;
  idPrefix?: string;
}

export function ButtonFields({
  item,
  onChange,
  onValidity,
  idPrefix = "button",
}: ButtonFieldsProps) {
  const [labelValid, setLabelValid] = useState(true);
  const [actionValid, setActionValid] = useState(true);
  const locked = isBackgroundLocked(item);

  useEffect(() => onValidity?.(labelValid && actionValid), [onValidity, labelValid, actionValid]);

  return (
    <div className="space-y-5">
      <TextField
        id={`${idPrefix}-name`}
        label={strings.button.label}
        error={strings.button.labelError}
        value={item.label}
        parse={parseLabel}
        onChange={(label) => onChange({ label })}
        onValidity={setLabelValid}
        maxLength={LABEL_LIMIT}
      />

      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">{strings.button.icon}</Label>
        <IconPicker icon={item.icon} onChange={onChange} />
        {locked && (
          <p className="text-[10px] leading-relaxed text-muted-foreground/70">
            Escolher outro ícone remove o logotipo oficial e libera a cor de fundo.
          </p>
        )}
      </div>

      <BackgroundPicker idPrefix={idPrefix} item={item} locked={locked} onChange={onChange} />
      <LabelColorPicker item={item} onChange={(labelColor) => onChange({ labelColor })} />
      <ActionEditor
        idPrefix={idPrefix}
        action={item.action}
        onChange={(action) => onChange({ action })}
        onValidity={setActionValid}
      />
    </div>
  );
}
