import { zodResolver } from "@hookform/resolvers/zod";
import { PcLinkCode, readCloudLink } from "@tapdeck/shared";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiError } from "@/api/api-error";
import { useServices } from "@/api/services";
import { FormInput } from "@/components/tapdeck/form-input";
import { FullScreenMessage, LoadingScreen } from "@/components/tapdeck/full-screen-message";
import { RequireAccount } from "@/components/tapdeck/require-account";
import { Button } from "@/components/ui/button";
import { accountStrings } from "@/i18n/pt-br-account";
import { accountError } from "@/lib/account-form";

const texts = accountStrings.link;

export const Route = createFileRoute("/vincular")({
  head: () => ({ meta: [{ title: "Vincular um PC — Tapdeck" }] }),
  component: () => (
    <RequireAccount>
      <LinkPcPage />
    </RequireAccount>
  ),
});

/** Aceita `abcd2345` e `ABCD 2345`: o hífen é só para facilitar a leitura. */
const toLinkCode = (text: string): string =>
  text
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^(.{4})(?=.)/, "$1-");
const CodeForm = z.object({
  code: z.string().refine((text) => PcLinkCode.safeParse(toLinkCode(text)).success, {
    message: texts.codeInvalid,
  }),
});

function LinkPcPage() {
  const { api } = useServices();
  const fromPc = readCloudLink("pcLink", useLocation().hash);
  const [code, setCode] = useState(fromPc);
  const [linked, setLinked] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const pending = useQuery({
    queryKey: ["pc-link", code],
    queryFn: () => api.findPcLink(code ?? ""),
    enabled: code !== null && linked === null,
    gcTime: 0,
  });

  if (linked !== null) {
    return (
      <FullScreenMessage title={texts.doneTitle} description={texts.doneHelp(linked)}>
        <Button asChild className="mt-6">
          <Link to="/dispositivos">{texts.connectPhone}</Link>
        </Button>
      </FullScreenMessage>
    );
  }
  if (code === null || pending.error) {
    const error = pending.error && linkError(pending.error);
    return <CodeScreen error={error ?? undefined} onSubmit={setCode} />;
  }
  if (!pending.data) return <LoadingScreen />;

  const { name } = pending.data;
  const approve = async () => {
    try {
      await api.approvePcLink(code);
      setLinked(name);
    } catch (error) {
      setFailure(linkError(error));
    }
  };
  return (
    <FullScreenMessage title={texts.confirmTitle(name)} description={texts.confirmHelp}>
      <p
        aria-label={texts.code}
        className="mt-6 rounded-xl border border-input bg-background py-5 text-center font-mono text-3xl tracking-[0.15em]"
      >
        {code}
      </p>
      {failure && (
        <p role="alert" className="mt-4 text-xs text-destructive">
          {failure}
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => void approve()}>{texts.confirm}</Button>
        <Button variant="outline" asChild className="border-input bg-transparent">
          <Link to="/dispositivos">{texts.cancel}</Link>
        </Button>
      </div>
    </FullScreenMessage>
  );
}

const linkError = (error: unknown): string =>
  error instanceof ApiError && error.code === "PAIRING_INVALID"
    ? texts.notFound
    : accountError(error);

function CodeScreen({
  error,
  onSubmit,
}: {
  error: string | undefined;
  onSubmit: (code: string) => void;
}) {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(CodeForm),
    defaultValues: { code: "" },
  });
  return (
    <FullScreenMessage title={texts.title} description={texts.askCode}>
      <form
        onSubmit={(event) => void handleSubmit((form) => onSubmit(toLinkCode(form.code)))(event)}
        noValidate
        className="mt-6 space-y-5"
      >
        <FormInput
          id="link-code"
          label={texts.code}
          autoComplete="off"
          autoFocus
          placeholder="ABCD-2345"
          maxLength={12}
          className="font-mono uppercase tracking-[0.15em]"
          error={formState.errors.code?.message ?? error}
          {...register("code")}
        />
        <div className="flex gap-3">
          <Button type="submit">{texts.next}</Button>
          <Button variant="outline" asChild className="border-input bg-transparent">
            <Link to="/dispositivos">{texts.cancel}</Link>
          </Button>
        </div>
      </form>
    </FullScreenMessage>
  );
}
