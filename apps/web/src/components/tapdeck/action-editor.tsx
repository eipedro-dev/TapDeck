import { HttpUrl, type Action, type ActionType, type KeyName } from "@tapdeck/shared";
import { useState } from "react";
import { ACTION_TYPE_LABELS, MEDIA_LABELS, SYSTEM_LABELS } from "@/i18n/pt-br";
import { strings } from "@/i18n/pt-br-screens";
import { parseAppTarget } from "@/lib/app-target";
import { HotkeyField } from "./hotkey-field";
import { OptionSelect } from "./option-select";
import { TextField } from "./text-field";

const parseUrl = (text: string): string | null => HttpUrl.safeParse(text.trim()).data ?? null;
const parseApp = (text: string): string | null => parseAppTarget(text)?.value ?? null;

/** A ação inicial de cada tipo. `null`: falta um dado que só o usuário sabe. */
const INITIAL_ACTION: Record<ActionType, Action | null> = {
  open_app: null,
  hotkey: null,
  media: { type: "media", command: "play_pause" },
  open_url: null,
  system: { type: "system", command: "lock" },
};

interface ActionEditorProps {
  idPrefix: string;
  action: Action;
  /** Só recebe ações completas. */
  onChange: (action: Action) => void;
  onValidity?: (valid: boolean) => void;
}

/** O tipo da ação e os campos dele. Trocou o tipo? A ação antiga vale até a nova ficar completa. */
export function ActionEditor({ idPrefix, action, onChange, onValidity }: ActionEditorProps) {
  // O tipo escolhido pode estar à frente da ação salva, enquanto o campo novo está vazio.
  const [type, setType] = useState<ActionType>(action.type);
  const [lastAction, setLastAction] = useState(action);
  if (action !== lastAction) {
    setLastAction(action);
    if (action.type !== lastAction.type) setType(action.type);
  }

  const selectType = (next: ActionType) => {
    setType(next);
    const initial = next === action.type ? action : INITIAL_ACTION[next];
    onValidity?.(initial !== null);
    if (initial) onChange(initial);
  };

  const changeKeys = (keys: KeyName[]) => {
    if (keys.length === 0) return;
    onValidity?.(true);
    onChange({ type: "hotkey", keys });
  };

  const fields = () => {
    switch (type) {
      case "hotkey":
        return (
          <HotkeyField
            id={`${idPrefix}-hotkey`}
            keys={action.type === "hotkey" ? action.keys : []}
            onChange={changeKeys}
          />
        );
      case "open_app":
        return (
          <TextField
            key="app"
            id={`${idPrefix}-app`}
            label={strings.action.app}
            help={strings.action.appHelp}
            error={strings.action.appError}
            value={action.type === "open_app" ? action.target.value : ""}
            parse={parseApp}
            onChange={(value) => {
              const target = parseAppTarget(value);
              if (target) onChange({ type: "open_app", target });
            }}
            placeholder="chrome.exe"
            className="font-mono text-xs"
            {...(onValidity && { onValidity })}
          />
        );
      case "open_url":
        return (
          <TextField
            key="url"
            id={`${idPrefix}-url`}
            label={strings.action.url}
            help={strings.action.urlHelp}
            error={strings.action.urlError}
            value={action.type === "open_url" ? action.url : ""}
            parse={parseUrl}
            onChange={(url) => onChange({ type: "open_url", url })}
            placeholder="https://"
            className="font-mono text-xs"
            {...(onValidity && { onValidity })}
          />
        );
      case "media":
        return (
          <OptionSelect
            id={`${idPrefix}-media`}
            label={strings.action.media}
            value={action.type === "media" ? action.command : "play_pause"}
            options={MEDIA_LABELS}
            onChange={(command) => onChange({ type: "media", command })}
          />
        );
      case "system":
        return (
          <OptionSelect
            id={`${idPrefix}-system`}
            label={strings.action.system}
            value={action.type === "system" ? action.command : "lock"}
            options={SYSTEM_LABELS}
            onChange={(command) => onChange({ type: "system", command })}
          />
        );
    }
  };

  return (
    <div className="space-y-5">
      <OptionSelect
        id={`${idPrefix}-action-type`}
        label={strings.action.type}
        value={type}
        options={ACTION_TYPE_LABELS}
        onChange={selectType}
      />
      {fields()}
      {type !== action.type && (
        <p role="status" className="text-[10px] leading-relaxed text-warning">
          {strings.action.incomplete}
        </p>
      )}
    </div>
  );
}
