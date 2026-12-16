import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useServices } from "@/api/services";
import { FormInput } from "@/components/tapdeck/form-input";
import { FullScreenMessage } from "@/components/tapdeck/full-screen-message";
import { TextLink } from "@/components/tapdeck/text-link";
import { Button } from "@/components/ui/button";
import { accountStrings } from "@/i18n/pt-br-account";
import { accountError, EmailField } from "@/lib/account-form";

const texts = accountStrings.forgot;

export const Route = createFileRoute("/recuperar")({
  head: () => ({ meta: [{ title: "Recuperar a senha — Tapdeck" }] }),
  component: ForgotPasswordPage,
});

const ForgotForm = z.object({ email: EmailField });

function ForgotPasswordPage() {
  const { api } = useServices();
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(ForgotForm),
    defaultValues: { email: "" },
  });

  const submit = handleSubmit(async (form) => {
    try {
      await api.requestPasswordReset(form);
      setSent(true);
    } catch (error) {
      setError("email", { message: accountError(error) }, { shouldFocus: true });
    }
  });

  if (sent) {
    return (
      <FullScreenMessage title={texts.sentTitle} description={texts.sentHelp}>
        <TextLink to="/entrar">{texts.back}</TextLink>
      </FullScreenMessage>
    );
  }
  return (
    <FullScreenMessage title={texts.title} description={texts.help}>
      <form onSubmit={(event) => void submit(event)} noValidate className="mt-6 space-y-5">
        <FormInput
          id="forgot-email"
          label={accountStrings.email}
          type="email"
          autoComplete="username"
          autoFocus
          error={formState.errors.email?.message}
          {...register("email")}
        />
        <Button type="submit" disabled={formState.isSubmitting} className="w-full">
          {texts.submit}
        </Button>
      </form>
      <TextLink to="/entrar">{texts.back}</TextLink>
    </FullScreenMessage>
  );
}
