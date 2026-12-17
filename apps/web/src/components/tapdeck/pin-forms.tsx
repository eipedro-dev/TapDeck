import { PinInput } from "@tapdeck/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ApiError } from "@/api/api-error";
import { KEYS } from "@/api/queries";
import { useServices } from "@/api/services";
import { Button } from "@/components/ui/button";
import { strings } from "@/i18n/pt-br-screens";
import { errorMessage } from "@/lib/error-message";
import { FormInput } from "./form-input";

const texts = strings.auth;

const Pin = z.string().refine((pin) => PinInput.safeParse({ pin }).success, texts.pinInvalid);
const samePin = { message: texts.pinMismatch, path: ["confirmPin"] };

const LoginForm = z.object({ pin: Pin });
const SetupForm = z
  .object({ pin: Pin, confirmPin: z.string() })
  .refine((form) => form.pin === form.confirmPin, samePin);
const ChangeForm = z
  .object({ currentPin: Pin, newPin: Pin, confirmPin: z.string() })
  .refine((form) => form.newPin === form.confirmPin, samePin);

const RetryAfter = z.object({ retryAfterSeconds: z.number() });

function pinError(error: unknown): string {
  if (!(error instanceof ApiError)) return errorMessage(error);
  if (error.code === "UNAUTHORIZED") return texts.wrongPin;
  if (error.code === "FORBIDDEN") return texts.setupOnlyOnPc;
  const retry = RetryAfter.safeParse(error.details);
  if (error.code !== "RATE_LIMITED" || !retry.success) return errorMessage(error);
  const seconds = Math.ceil(retry.data.retryAfterSeconds);
  return texts.locked(
    seconds < 60 ? texts.seconds(seconds) : texts.minutes(Math.ceil(seconds / 60)),
  );
}

const pinInputProps = {
  type: "password",
  inputMode: "numeric",
  maxLength: 12,
  className: "font-mono tracking-[0.3em]",
} as const;

/** Confere a sessão de novo: com ela válida, a central abre. */
function useEnter() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: KEYS.auth });
}

export function LoginPinForm() {
  const { api } = useServices();
  const enter = useEnter();
  const { register, handleSubmit, setError, resetField, formState } = useForm({
    resolver: zodResolver(LoginForm),
    defaultValues: { pin: "" },
  });

  const submit = handleSubmit(async (form) => {
    try {
      await api.login(form);
      await enter();
    } catch (error) {
      resetField("pin");
      setError("pin", { message: pinError(error) }, { shouldFocus: true });
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="mt-6 space-y-5">
      <FormInput
        id="login-pin"
        label={texts.pin}
        autoFocus
        autoComplete="current-password"
        error={formState.errors.pin?.message}
        {...pinInputProps}
        {...register("pin")}
      />
      <Button type="submit" disabled={formState.isSubmitting} className="w-full">
        {texts.loginSubmit}
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">{texts.forgot}</p>
    </form>
  );
}

export function SetupPinForm() {
  const { api } = useServices();
  const enter = useEnter();
  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(SetupForm),
    defaultValues: { pin: "", confirmPin: "" },
  });

  const submit = handleSubmit(async ({ pin }) => {
    try {
      await api.setupPin({ pin });
    } catch (error) {
      setError("pin", { message: pinError(error) });
      // Outro navegador pode ter criado o PIN: aí o que falta é entrar.
      if (!(error instanceof ApiError && error.code === "CONFLICT")) return;
    }
    await enter();
  });

  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="mt-6 space-y-5">
      <FormInput
        id="setup-pin"
        label={texts.newPin}
        help={texts.pinHelp}
        autoFocus
        autoComplete="new-password"
        error={formState.errors.pin?.message}
        {...pinInputProps}
        {...register("pin")}
      />
      <FormInput
        id="setup-confirm"
        label={texts.confirmPin}
        autoComplete="new-password"
        error={formState.errors.confirmPin?.message}
        {...pinInputProps}
        {...register("confirmPin")}
      />
      <Button type="submit" disabled={formState.isSubmitting} className="w-full">
        {texts.setupSubmit}
      </Button>
    </form>
  );
}

export function ChangePinForm() {
  const { api } = useServices();
  const { register, handleSubmit, setError, reset, formState } = useForm({
    resolver: zodResolver(ChangeForm),
    defaultValues: { currentPin: "", newPin: "", confirmPin: "" },
  });

  const submit = handleSubmit(async ({ currentPin, newPin }) => {
    try {
      await api.changePin({ currentPin, newPin });
      reset();
      toast.success(texts.changed);
    } catch (error) {
      setError("currentPin", { message: pinError(error) }, { shouldFocus: true });
    }
  });

  const { errors } = formState;
  return (
    <form onSubmit={(event) => void submit(event)} noValidate className="space-y-5 p-5">
      <div className="grid gap-5 sm:grid-cols-3">
        <FormInput
          id="change-current"
          label={texts.currentPin}
          autoComplete="current-password"
          error={errors.currentPin?.message}
          {...pinInputProps}
          {...register("currentPin")}
        />
        <FormInput
          id="change-new"
          label={texts.newPin}
          help={texts.pinHelp}
          autoComplete="new-password"
          error={errors.newPin?.message}
          {...pinInputProps}
          {...register("newPin")}
        />
        <FormInput
          id="change-confirm"
          label={texts.confirmPin}
          autoComplete="new-password"
          error={errors.confirmPin?.message}
          {...pinInputProps}
          {...register("confirmPin")}
        />
      </div>
      <Button
        type="submit"
        variant="outline"
        disabled={formState.isSubmitting}
        className="border-input bg-transparent"
      >
        {texts.changeSubmit}
      </Button>
    </form>
  );
}
