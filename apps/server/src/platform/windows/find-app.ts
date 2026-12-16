import { execFile } from 'node:child_process';
import { access, readdir } from 'node:fs/promises';
import { join, win32 } from 'node:path';

const APP_PATHS = 'Software\\Microsoft\\Windows\\CurrentVersion\\App Paths';

export interface AppLookup {
  exists(file: string): Promise<boolean>;
  /** Caminho registrado para o executável em *App Paths*. */
  registeredPath(exe: string): Promise<string | undefined>;
  /** Atalhos (.lnk) do Menu Iniciar. */
  startMenuShortcuts(): Promise<string[]>;
}

/**
 * Acha o arquivo a abrir. Um caminho completo vale como está. Só o nome ("chrome.exe") é
 * procurado no registro e depois no Menu Iniciar ("Steam.lnk" para "steam.exe").
 */
export async function findApp(
  value: string,
  lookup: AppLookup = windowsLookup,
): Promise<string> {
  if (win32.isAbsolute(value)) {
    if (await lookup.exists(value)) return value;
  } else if (win32.basename(value) === value) {
    const registered = await lookup.registeredPath(value);
    if (registered && (await lookup.exists(registered))) return registered;

    const name = shortcutName(value);
    const shortcut = (await lookup.startMenuShortcuts()).find(
      (file) => shortcutName(file) === name,
    );
    if (shortcut) return shortcut;
  }
  throw new Error(`Application not found: ${value}`);
}

/** Nome sem extensão. Alguns instaladores acrescentam a arquitetura: "OBS Studio (64bit)". */
const shortcutName = (file: string): string =>
  win32
    .parse(file)
    .name.toLowerCase()
    .replace(/ \((64|32)[ -]?bit\)$/, '');

/** Extrai o caminho da saída do `reg query`, cujo rótulo muda com o idioma do Windows. */
export function parseRegistryValue(output: string): string | undefined {
  return /REG_(?:EXPAND_)?SZ\s+(.+?)\s*$/m
    .exec(output)?.[1]
    ?.replace(/^"(.*)"$/, '$1')
    .replace(/%([^%]+)%/g, (match, name: string) => process.env[name] ?? match);
}

function queryRegistry(key: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    execFile(
      'reg.exe',
      ['query', key, '/ve'],
      { windowsHide: true },
      (error, stdout) =>
        // Chave ausente sai com erro: para nós é só "não registrado".
        resolve(error ? undefined : parseRegistryValue(stdout)),
    );
  });
}

/**
 * Atalhos de uma pasta e das subpastas. Não usa `readdir` recursivo: em Windows traduzido, o Menu
 * Iniciar tem junções sem permissão de leitura ("Programas"), e uma só faria tudo falhar.
 */
export async function listShortcuts(folder: string): Promise<string[]> {
  const entries = await readdir(folder, { withFileTypes: true }).catch(
    () => [],
  );
  const found = await Promise.all(
    entries.map(async (entry) => {
      const file = join(folder, entry.name);
      // Junção não conta como pasta aqui, então não é seguida.
      if (entry.isDirectory()) return listShortcuts(file);
      return /\.lnk$/i.test(entry.name) ? [file] : [];
    }),
  );
  return found.flat();
}

const windowsLookup: AppLookup = {
  exists: (file) =>
    access(file).then(
      () => true,
      () => false,
    ),
  registeredPath: async (exe) =>
    (await queryRegistry(`HKCU\\${APP_PATHS}\\${exe}`)) ??
    (await queryRegistry(`HKLM\\${APP_PATHS}\\${exe}`)),
  startMenuShortcuts: async () => {
    const menus = [process.env.APPDATA, process.env.ProgramData]
      .filter((root) => root !== undefined)
      .map((root) => join(root, 'Microsoft', 'Windows', 'Start Menu'));
    return (await Promise.all(menus.map(listShortcuts))).flat();
  },
};
