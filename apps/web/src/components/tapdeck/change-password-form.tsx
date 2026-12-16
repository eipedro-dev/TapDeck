import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useServices } from "@/api/services";
import { Button } from "@/components/ui/button";
import { accountStrings } from "@/i18n/pt-br-account";
import { accountError, NewPasswordField, PasswordField, samePassword } from "@/lib/account-form";
import { FormInput } from "./form-input";
import { NewPasswordFields } from "./new-password-fields";

const texts = accountStrings.change;

const ChangeForm = z
  .object({ current: PasswordField, password: NewPasswordField, confirm: z.string() })
  .refine((form) => form.password === form.confirm, samePassword);

export function ChangePasswordForm() {
  const { api } = useServices();
  const { register, handleSubmit, setError, reset, formState } = useForm({
    resolver: zodResolver(ChangeForm),
    defaultValues: { current: "", password: "", confirm: "" },
  });

  const submit = handleSubmit(async ({ current, password }) => {
    try {
      await api.changePassword({ currentPassword: current, newPassword: password });
      reset();
      toast.success(texts.done);
    } catch (error) {
      const message = accountError(error, { FORBIDDEN: texts.wrong });
      setError("current", { message }, { shouldFocus: true });
    }
  });

  const { errors } = formState;
  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-5 p-5">
      <div className="grid gap-5 sm:grid-cols-3">
        <FormInput
          id="change-current"
          label={accountStrings.currentPassword}
          type="password"
          autoComplete="current-password"
          error={errors.current?.message}
          {...register("current")}
        />
        <NewPasswordFields
          idPrefix="change"
          label={accountStrings.newPassword}
          password={{ input: register("password"), error: errors.password?.message }}
          confirm={{ input: register("confirm"), error: errors.confirm?.message }}
        />
      </div>
      <Button
        type="submit"
        variant="outline"
        disabled={formState.isSubmitting}
        className="border-input bg-transparent"
      >
        {texts.submit}
      </Button>
    </form>
  );
}
