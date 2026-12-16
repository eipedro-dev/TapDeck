import { DEVICE_LOGIN_TTL_MS, type Device } from "@tapdeck/shared";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useServices } from "@/api/services";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNow } from "@/hooks/use-now";
import { strings } from "@/i18n/pt-br-screens";
import { errorMessage } from "@/lib/error-message";
import { formatCountdown } from "@/lib/time";

const texts = strings.deviceLogin;

interface DeviceLoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  devices: readonly Device[];
}

/** O QR que entra nesta conta pelo celular, sem digitar a senha nele. */
export function DeviceLoginDialog({ open, onOpenChange, devices }: DeviceLoginDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-popover">
        <DialogHeader>
          <DialogTitle>{texts.title}</DialogTitle>
          <DialogDescription>{texts.description}</DialogDescription>
        </DialogHeader>
        <LoginCode devices={devices} onConnected={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function LoginCode({
  devices,
  onConnected,
}: {
  devices: readonly Device[];
  onConnected: () => void;
}) {
  const { api } = useServices();
  const { data, error, dataUpdatedAt, isFetching, refetch } = useQuery({
    queryKey: ["device-login"],
    queryFn: () => api.createDeviceLogin(),
    // Cada código vale uma vez: nunca reaproveita o da última abertura.
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  useCloseWhenConnected(devices, onConnected);

  // Conta a partir da chegada: o relógio do servidor pode não bater com o deste navegador.
  const now = useNow(1_000);
  const secondsLeft = Math.ceil(
    Math.min(DEVICE_LOGIN_TTL_MS, dataUpdatedAt + DEVICE_LOGIN_TTL_MS - now) / 1_000,
  );

  if (error && !isFetching) {
    return <Expired message={errorMessage(error)} onRenew={() => void refetch()} />;
  }
  if (!data || isFetching) {
    return (
      <p role="status" className="py-20 text-center text-sm text-muted-foreground">
        {texts.creating}
      </p>
    );
  }
  if (secondsLeft <= 0) return <Expired message={texts.expired} onRenew={() => void refetch()} />;
  return (
    <div className="flex flex-col items-center gap-4 py-2 text-center">
      <div className="rounded-2xl bg-white p-4">
        <QRCodeSVG value={data.qrPayload} size={220} title={texts.title} />
      </div>
      <p className="font-mono text-xs text-foreground">
        {texts.expiresIn(formatCountdown(secondsLeft))}
      </p>
      <p className="text-xs text-muted-foreground">{texts.warning}</p>
    </div>
  );
}

function Expired({ message, onRenew }: { message: string; onRenew: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-14 text-center">
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
      <Button onClick={onRenew}>{texts.renew}</Button>
    </div>
  );
}

/** Um aparelho que não estava na lista quando o código abriu: foi ele que escaneou. */
function useCloseWhenConnected(devices: readonly Device[], onConnected: () => void) {
  const known = useRef(new Set(devices.map((device) => device.id)));
  useEffect(() => {
    const added = devices.find((device) => !known.current.has(device.id));
    if (!added) return;
    known.current.add(added.id);
    toast.success(texts.connected(added.name));
    onConnected();
  }, [devices, onConnected]);
}
