import { zodResolver } from "@hookform/resolvers/zod";
import { PersonName, readCloudLink } from "@tapdeck/shared";
import { createFileRoute, Navigate, useLocation } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAccount } from "@/api/queries";
import { useServices } from "@/api/services";
import { FormInput } from "@/components/tapdeck/form-input";
import { FullScreenMessage } from "@/components/tapdeck/full-screen-message";
import { NewPasswordFields } from "@/components/tapdeck/new-password-fields";
import { TextLink } from "@/components/tapdeck/text-link";
import { Button } from "@/components/ui/button";
import { accountStrings } from "@/i18n/pt-br-account";
import { accountError, EmailField, NewPasswordField, samePassword } from "@/lib/account-form";
import { useSession } from "@/state/use-session";

const texts = accountStrings.signup;

export const Route = createFileRoute("/cadastro")({
  head: () => ({ meta: [{ title: "Criar conta — Tapdeck" }] }),
  component: SignupPage,
});

const SignupForm = z
  .object({
    name: z
      .string()
      .refine((name) => PersonName.safeParse(name).success, accountStrings.nameRequired),
    email: EmailField,
    password: NewPasswordField,
    confirm: z.string(),
  })
  .refine((form) => form.password === form.confirm, samePassword);

function SignupPage() {
  const { data: account } = useAccount();
  // Acabou de criar: os primeiros passos ficam em Dispositivos. `replace` tira o convite do
  // histórico do navegador. O endereço é lido só em `SignupScreen`: aqui, cada mudança dele
  // renderizaria o `Navigate` de novo e recomeçaria a navegação, sem fim.
  return account ? <Navigate to="/dispositivos" replace /> : <SignupScreen />;
}

function SignupScreen() {
  const invite = readCloudLink("invite", useLocation().hash);

  if (!invite) {
    return (
      <FullScreenMessage title={texts.noInviteTitle} description={texts.noInviteHelp}>
        <TextLink to="/entrar">{texts.back}</TextLink>
      </FullScreenMessage>
    );
  }
  return (
    <FullScreenMessage title={texts.title} description={texts.help}>
      <SignupFields invite={invite} />
      <TextLink to="/entrar">{texts.back}</TextLink>
    </FullScreenMessage>
  );
}

function SignupFields({ invite }: { invite: string }) {
  const { api } = useServices();
  const { enter } = useSession();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(SignupForm),
    defaultValues: { name: "", email: "", password: "", confirm: "" },
  });

  const submit = handleSubmit(async ({ confirm, ...form }) => {
    try {
      enter(await api.signup({ ...form, invite }));
    } catch (error) {
      setError("root", { message: accountError(error, { SIGNUP_REFUSED: texts.refused }) });
    }
  });

  const { errors } = formState;
  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="mt-6 space-y-5">
      <FormInput
        id="signup-name"
        label={accountStrings.name}
        autoComplete="name"
        maxLength={64}
        autoFocus
        error={errors.name?.message}
        {...register("name")}
      />
      <FormInput
        id="signup-email"
        label={accountStrings.email}
        type="email"
        autoComplete="username"
        error={errors.email?.message}
        {...register("email")}
      />
      <NewPasswordFields
        idPrefix="signup"
        label={accountStrings.password}
        password={{ input: register("password"), error: errors.password?.message }}
        confirm={{ input: register("confirm"), error: errors.confirm?.message }}
      />
      {errors.root && (
        <p role="alert" className="text-xs leading-relaxed text-destructive">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" disabled={formState.isSubmitting} className="w-full">
        {texts.submit}
      </Button>
    </form>
  );
}
