import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FormInputProps extends ComponentProps<typeof Input> {
  id: string;
  label: string;
  help?: string;
  error?: string | undefined;
}

/** Campo de formulário (react-hook-form) com rótulo, ajuda e erro. */
export function FormInput({ id, label, help, error, className, ...inputProps }: FormInputProps) {
  const message = error ?? help;
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={message ? `${id}-message` : undefined}
        className={cn("border-input bg-background", error && "border-destructive", className)}
        {...inputProps}
      />
      {message && (
        <p
          id={`${id}-message`}
          role={error ? "alert" : undefined}
          className={cn("text-xs text-muted-foreground", error && "text-destructive")}
        >
          {message}
        </p>
      )}
    </div>
  );
}
