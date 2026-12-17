import { createFileRoute, Link } from "@tanstack/react-router";
import { QRCodeSVG } from "qrcode.react";
import type { ReactNode } from "react";
import { TapdeckLogo } from "@/components/tapdeck/logo";
import { Button } from "@/components/ui/button";
import { accountStrings } from "@/i18n/pt-br-account";
import { DOWNLOADS } from "@/lib/downloads";
import { Download, MonitorCog, Smartphone, type AppIcon } from "@/lib/icons";

const texts = accountStrings.download;

// Pública de propósito: o celular abre esta página antes de ter o aplicativo.
export const Route = createFileRoute("/baixar")({
  head: () => ({
    meta: [
      { title: "Baixar o app — Tapdeck" },
      { name: "description", content: "Instale o Tapdeck no Windows e no celular Android." },
    ],
  }),
  component: DownloadPage,
});

const PC_STEPS = [
  "Baixe o arquivo, clique nele com o botão direito e escolha “Extrair tudo”.",
  "Na pasta extraída, abra “Tapdeck”. Se o Windows disser que não conhece o programa, clique em “Mais informações” e depois em “Executar assim mesmo”.",
  "Se o Firewall perguntar, permita em redes privadas: é por ali que o celular chega ao PC.",
  "O navegador abre com um código. Confira se é o mesmo da janela e aceite.",
];
const PHONE_STEPS = [
  "Abra esta página no celular e baixe o APK. Se o navegador avisar que o arquivo pode ser perigoso, escolha baixar mesmo assim.",
  "Abra o arquivo. O Android pede para permitir a instalação por fontes desconhecidas: toque em “Configurações”, ligue a permissão para o navegador e volte.",
  "Se o Play Protect aparecer, toque em “Mais detalhes” e em “Instalar assim mesmo”. Ele avisa porque o app não vem da Play Store.",
  "Abra o Tapdeck, escaneie o QR Code de “Dispositivos” na central e use o mesmo Wi-Fi do PC.",
];

function DownloadPage() {
  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-[1000px] animate-slide-up">
        <div className="flex items-center justify-between">
          <TapdeckLogo />
          <Button variant="outline" asChild className="border-input bg-transparent">
            <Link to="/">{texts.back}</Link>
          </Button>
        </div>
        <h1 className="mt-12 text-2xl font-medium tracking-[-0.04em] sm:text-[28px]">
          {texts.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{texts.help}</p>

        <div className="mt-8 grid items-start gap-5 lg:grid-cols-2">
          <DownloadCard
            icon={MonitorCog}
            title={texts.pcTitle}
            button={texts.pcButton}
            href={DOWNLOADS.pc}
            steps={PC_STEPS}
          />
          <DownloadCard
            icon={Smartphone}
            title={texts.phoneTitle}
            button={texts.phoneButton}
            href={DOWNLOADS.phone}
            steps={PHONE_STEPS}
          >
            <div className="mt-6 hidden items-center gap-4 border-t border-border pt-5 lg:flex">
              <div className="rounded-xl bg-white p-2.5">
                <QRCodeSVG
                  value={`${window.location.origin}/baixar`}
                  size={88}
                  title={texts.phoneQr}
                />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">{texts.phoneQr}</p>
            </div>
          </DownloadCard>
        </div>
      </div>
    </main>
  );
}

function DownloadCard({
  icon: Icon,
  title,
  button,
  href,
  steps,
  children,
}: {
  icon: AppIcon;
  title: string;
  button: string;
  href: string;
  steps: readonly string[];
  children?: ReactNode;
}) {
  return (
    <section className="surface-panel p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-orange-soft text-primary">
            <Icon className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-medium">{title}</h2>
        </div>
        <Button asChild>
          <a href={href}>
            <Download /> {button}
          </a>
        </Button>
      </div>
      <ol className="mt-6 space-y-4">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-4">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-background font-mono text-[9px] text-primary">
              {index + 1}
            </span>
            <p className="pt-1 text-xs leading-relaxed text-muted-foreground">{step}</p>
          </li>
        ))}
      </ol>
      {children}
    </section>
  );
}
