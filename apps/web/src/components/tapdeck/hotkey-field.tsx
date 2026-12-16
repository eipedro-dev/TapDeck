import type { KeyName } from "@tapdeck/shared";
import { useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { strings } from "@/i18n/pt-br-screens";
import { isModifier, keyLabel, keysFromEvent, MAIN_KEYS, MODIFIERS } from "@/lib/hotkey";
import { cn } from "@/lib/utils";
import { OptionSelect } from "./option-select";

const NO_KEY = "none";

const MAIN_KEY_OPTIONS = {
  [NO_KEY]: strings.action.hotkeyNoMain,
  ...Object.fromEntries(MAIN_KEYS.map((key) => [key, keyLabel(key)])),
} as Record<KeyName | typeof NO_KEY, string>;

interface HotkeyFieldProps {
  id: string;
  keys: readonly KeyName[];
  onChange: (keys: KeyName[]) => void;
}

/**
 * Atalho de teclado: gravado ao pressionar as teclas ou montado à mão. O navegador guarda alguns
 * atalhos para si (Ctrl + W, por exemplo); esses só dá para montar.
 */
export function HotkeyField({ id, keys, onChange }: HotkeyFieldProps) {
  const [recording, setRecording] = useState(false);
  const modifiers = MODIFIERS.filter((key) => keys.includes(key));
  const main = keys.find((key) => !isModifier(key));

  const toggleModifier = (key: (typeof MODIFIERS)[number]) => {
    const next = MODIFIERS.filter((other) => (other === key) !== modifiers.includes(other));
    onChange(main ? [...next, main] : next);
  };

  const record = (event: KeyboardEvent) => {
    if (!recording) return;
    event.preventDefault();
    event.stopPropagation();
    const pressed = keysFromEvent(event.nativeEvent);
    if (!pressed) return;
    onChange(pressed);
    setRecording(false);
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">{strings.action.hotkey}</Label>
        <div role="group" aria-label={strings.action.hotkey} className="grid grid-cols-4 gap-1.5">
          {MODIFIERS.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={modifiers.includes(key)}
              onClick={() => toggleModifier(key)}
              className={cn(
                "h-9 cursor-pointer rounded-lg border border-input bg-background font-mono text-[10px] text-muted-foreground transition hover:border-muted-foreground hover:text-foreground",
                modifiers.includes(key) && "border-primary bg-orange-soft text-foreground",
              )}
            >
              {key}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <OptionSelect
          id={`${id}-main`}
          label={strings.action.hotkeyMain}
          value={main ?? NO_KEY}
          options={MAIN_KEY_OPTIONS}
          onChange={(key) => onChange(key === NO_KEY ? modifiers : [...modifiers, key])}
        />
        <Button
          type="button"
          variant="outline"
          aria-pressed={recording}
          onClick={() => setRecording(true)}
          onKeyDown={record}
          onBlur={() => setRecording(false)}
          className={cn(
            "border-input bg-transparent text-xs",
            recording && "border-primary bg-orange-soft text-foreground",
          )}
        >
          {recording ? strings.action.hotkeyRecording : strings.action.hotkeyRecord}
        </Button>
      </div>
      <p className="text-[10px] leading-relaxed text-muted-foreground/70">
        {strings.action.hotkeyHelp}
      </p>
    </div>
  );
}
