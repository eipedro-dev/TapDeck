import { AppTarget } from "@tapdeck/shared";

/**
 * Entende o que foi digitado no campo do aplicativo: um programa ("chrome.exe", caminho completo
 * ou atalho .lnk), um app da loja ("Nome_abc!App") ou `ms-settings:`. `null` se não for nenhum.
 */
export function parseAppTarget(text: string): AppTarget | null {
  const value = text.trim();
  for (const kind of ["path", "uwp", "protocol"]) {
    const target = AppTarget.safeParse({ kind, value });
    if (target.success) return target.data;
  }
  return null;
}
