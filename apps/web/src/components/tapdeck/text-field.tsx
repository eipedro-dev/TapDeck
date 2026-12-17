import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface TextFieldProps extends Omit<ComponentProps<typeof Input>, "value" | "onChange"> {
  id: string;
  label: string;
  value: string;
  /** O valor a salvar, ou `null` enquanto o texto não serve. */
  parse: (text: string) => string | null;
  error: string;
  help?: string;
  /** Só recebe valores que servem. */
  onChange: (value: string) => void;
  onValidity?: (valid: boolean) => void;
}

/**
 * Campo que salva sozinho. O texto digitado fica aqui; quem usa só recebe valores válidos, então
 * um campo pela metade nunca chega ao botão.
 */
export function TextField({
  id,
  label,
  value,
  parse,
  error,
  help,
  onChange,
  onValidity,
  className,
  ...inputProps
}: TextFieldProps) {
  const [text, setText] = useState(value);
  const [touched, setTouched] = useState(false);
  const [lastValue, setLastValue] = useState(value);
  // Mudou por fora (outro navegador ou uma recusa do servidor): mostra o valor novo.
  if (value !== lastValue) {
    setLastValue(value);
    if (parse(text) !== value) setText(value);
  }

  const invalid = touched && parse(text) === null;
  const message = invalid ? error : help;
  const type = (next: string) => {
    const parsed = parse(next);
    setText(next);
    setTouched(true);
    onValidity?.(parsed !== null);
    if (parsed !== null) onChange(parsed);
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        {...inputProps}
        id={id}
        value={text}
        onChange={(event) => type(event.target.value)}
        onBlur={() => setTouched(true)}
        aria-invalid={invalid}
        aria-describedby={message ? `${id}-message` : undefined}
        className={cn("border-input bg-background", invalid && "border-destructive", className)}
      />
      {message && (
        <p
          id={`${id}-message`}
          className={cn(
            "text-[10px] leading-relaxed text-muted-foreground/70",
            invalid && "text-destructive",
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}
