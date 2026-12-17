import { useEffect, useState } from "react";

/** A hora atual, atualizada de tempos em tempos: para contagens e "há 5 minutos". */
export function useNow(everyMs: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);
  return now;
}
