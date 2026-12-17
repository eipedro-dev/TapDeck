import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { readCloudLink } from "@tapdeck/shared";
import { createFileRoute, useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/api/api-error";
import { KEYS } from "@/api/queries";
import { useServices } from "@/api/services";
import { FullScreenMessage } from "@/components/tapdeck/full-screen-message";
import { NewPasswordFields } from "@/components/tapdeck/new-password-fields";
import { TextLink } from "@/components/tapdeck/text-link";
import { Button } from "@/components/ui/button";
import { accountStrings } from "@/i18n/pt-br-account";
import { accountError, NewPasswordField, samePassword } from "@/lib/account-form";

const texts = accountStrings.reset;

export const Route = createFileRoute("/nova-senha")({
  head: () => ({ meta: [{ title: "Nova senha — Tapdeck" }] }),
  component: ResetPasswordPage,
});

const ResetForm = z
  .object({ password: NewPasswordField, confirm: z.string() })
  .refine((form) => form.password === form.confirm, samePassword);

function ResetPasswordPage() {
  const token = readCloudLink("passwordReset", useLocation().hash);
  const [result, setResult] = useState<"done" | "invalid" | null>(token ? null : "invalid");
  const { api } = useServices();
  const queryClient = useQueryClient();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(ResetForm),
    defaultValues: { password: "", confirm: "" },
  });

  const submit = handleSubmit(async ({ password }) => {
    try {
      await api.resetPassword({ token: token ?? "", password });
      // A troca encerrou as sessões da conta: a deste navegador pode ser uma delas.
      void queryClient.invalidateQueries({ queryKey: KEYS.account });
      setResult("done");
    } catch (error) {
      if (error instanceof ApiError && error.code === "RESET_LINK_INVALID") setResult("invalid");
      else setError("password", { message: accountError(error) }, { shouldFocus: true });
    }
  });

  if (result === "done") {
    return (
      <FullScreenMessage title={texts.doneTitle} description={texts.doneHelp}>
        <TextLink to="/entrar">{accountStrings.login.submit}</TextLink>
      </FullScreenMessage>
    );
  }
  if (result === "invalid") {
    return (
      <FullScreenMessage title={texts.invalid} description={texts.invalidHelp}>
        <TextLink to="/recuperar">{texts.again}</TextLink>
      </FullScreenMessage>
    );
  }
  const { errors } = formState;
  return (
    <FullScreenMessage title={texts.title} description={texts.help}>
      <form onSubmit={(event) => void submit(event)} noValidate className="mt-6 space-y-5">
        <NewPasswordFields
          idPrefix="reset"
          label={accountStrings.newPassword}
          password={{ input: register("password"), error: errors.password?.message }}
          confirm={{ input: register("confirm"), error: errors.confirm?.message }}
        />
        <Button type="submit" disabled={formState.isSubmitting} className="w-full">
          {texts.submit}
        </Button>
      </form>
    </FullScreenMessage>
  );
}
