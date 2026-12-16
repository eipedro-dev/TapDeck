import type { UseFormRegisterReturn } from "react-hook-form";
import { accountStrings as texts } from "@/i18n/pt-br-account";
import { FormInput } from "./form-input";

interface Field {
  input: UseFormRegisterReturn;
  error: string | undefined;
}

/** A senha nova e a repetição dela, iguais no cadastro, na recuperação e na troca. */
export function NewPasswordFields({
  idPrefix,
  label,
  password,
  confirm,
}: {
  idPrefix: string;
  label: string;
  password: Field;
  confirm: Field;
}) {
  return (
    <>
      <FormInput
        id={`${idPrefix}-password`}
        label={label}
        help={texts.passwordHelp}
        type="password"
        autoComplete="new-password"
        error={password.error}
        {...password.input}
      />
      <FormInput
        id={`${idPrefix}-confirm`}
        label={texts.confirmPassword}
        type="password"
        autoComplete="new-password"
        error={confirm.error}
        {...confirm.input}
      />
    </>
  );
}
