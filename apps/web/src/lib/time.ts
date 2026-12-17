import { format, formatDistanceToNowStrict } from "date-fns";
import { ptBR } from "date-fns/locale/pt-BR";

const JUST_NOW_MS = 10_000;

/** "agora", "há 5 minutos". */
export const timeAgo = (at: number): string =>
  Date.now() - at < JUST_NOW_MS
    ? "agora"
    : formatDistanceToNowStrict(at, { locale: ptBR, addSuffix: true });

export const formatDate = (at: number): string => format(at, "dd/MM/yyyy");

/** Segundos como "1:05". */
export const formatCountdown = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
