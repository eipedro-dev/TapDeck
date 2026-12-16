import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useServices } from "@/api/services";
import { Button } from "@/components/ui/button";
import { accountStrings } from "@/i18n/pt-br-account";
import { accountError, EmailField, PasswordField } from "@/lib/account-form";
import { useSession } from "@/state/use-session";
import { FormInput } from "./form-input";
import { FullScreenMessage } from "./full-screen-message";

const texts = accountStrings.login;
const LoginForm = z.object({ email: EmailField, password: PasswordField });

export function LoginScreen() {
  const { api } = useServices();
  const { enter } = useSession();
  const { register, handleSubmit, setError, resetField, formState } = useForm({
    resolver: zodResolver(LoginForm),
    defaultValues: { email: "", password: "" },
  });

  const submit = handleSubmit(async (form) => {
    try {
      enter(await api.login(form));
    } catch (error) {
      resetField("password");
      const message = accountError(error, { UNAUTHORIZED: texts.wrong });
      setError("password", { message }, { shouldFocus: true });
    }
  });

  const { errors } = formState;
  return (
    <FullScreenMessage title={texts.title} description={texts.help}>
      <form onSubmit={(event) => void submit(event)} noValidate className="mt-6 space-y-5">
        <FormInput
          id="login-email"
          label={accountStrings.email}
          type="email"
          autoComplete="username"
          autoFocus
          error={errors.email?.message}
          {...register("email")}
        />
        <FormInput
          id="login-password"
          label={accountStrings.password}
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <Button type="submit" disabled={formState.isSubmitting} className="w-full">
          {texts.submit}
        </Button>
      </form>
      <div className="mt-5 flex justify-between text-xs">
        <Link to="/recuperar" className="text-primary hover:underline">
          {texts.forgot}
        </Link>
        <Link to="/baixar" className="text-muted-foreground hover:text-foreground">
          {texts.download}
        </Link>
      </div>
      <p className="mt-6 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
        {texts.noAccount}
      </p>
    </FullScreenMessage>
  );
}
