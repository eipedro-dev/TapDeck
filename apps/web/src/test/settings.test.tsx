import { DEFAULT_LAYOUT } from "@tapdeck/shared";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ANA, createFakeServer, INVITE, PASSWORD } from "./fake-api";
import { renderApp } from "./render-app";

const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function openSettings(server = createFakeServer()) {
  await renderApp("/configuracoes", server);
  await screen.findByRole("heading", { name: "Do seu jeito, sem complicação" });
  return server;
}

afterEach(() => vi.restoreAllMocks());

describe("password", () => {
  const change = (current: string) => {
    fill("Senha atual", current);
    fill("Nova senha", "outra frase comprida");
    fill("Repita a senha", "outra frase comprida");
    press("Trocar a senha");
  };

  it("changes it", async () => {
    const { api } = await openSettings();
    change(PASSWORD);
    await waitFor(() =>
      expect(api.changePassword).toHaveBeenCalledWith({
        currentPassword: PASSWORD,
        newPassword: "outra frase comprida",
      }),
    );
    expect(await screen.findByText("Senha trocada")).toBeInTheDocument();
    expect(screen.getByLabelText("Senha atual")).toHaveValue("");
  });

  it("refuses a wrong current password without leaving the app", async () => {
    await openSettings();
    change("errada");
    expect(await screen.findByRole("alert")).toHaveTextContent("Senha atual incorreta.");
  });

  it("refuses a short password before sending it", async () => {
    const { api } = await openSettings();
    fill("Senha atual", PASSWORD);
    fill("Nova senha", "curta");
    fill("Repita a senha", "curta");
    press("Trocar a senha");
    expect(await screen.findByRole("alert")).toHaveTextContent("Use de 10 a 128 caracteres.");
    expect(api.changePassword).not.toHaveBeenCalled();
  });
});

describe("invites", () => {
  it("creates a link, shown only once, and cancels it", async () => {
    const { api } = await openSettings();
    expect(await screen.findByText("Nenhum convite ainda.")).toBeInTheDocument();

    press("Criar convite");

    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByLabelText("Link do convite")).toHaveValue(
      `https://tapdeck.example/cadastro#convite=${INVITE}`,
    );
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(await screen.findByText(/Aberto até/)).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(INVITE))).toBeNull();

    press("Cancelar convite");
    const confirm = within(await screen.findByRole("alertdialog"));
    fireEvent.click(confirm.getByRole("button", { name: "Cancelar convite" }));
    expect(await screen.findByText("Nenhum convite ainda.")).toBeInTheDocument();
    expect(api.cancelInvite).toHaveBeenCalledTimes(1);
  });

  it("shows who used each one", async () => {
    const day = { createdAt: 1, expiresAt: 2 };
    await openSettings(
      createFakeServer({
        invites: [
          { id: "i1", ...day, usedBy: "Bia" },
          { id: "i2", ...day, usedBy: null },
        ],
      }),
    );
    expect(await screen.findByText("Usado por Bia")).toBeInTheDocument();
    expect(screen.getByText("Vencido")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancelar convite" })).toBeNull();
  });

  it("only appears for the administrator", async () => {
    const { api } = await openSettings(createFakeServer({ account: { ...ANA, role: "member" } }));
    expect(screen.queryByText("Convites")).toBeNull();
    expect(api.listInvites).not.toHaveBeenCalled();
  });
});

describe("backup", () => {
  const choose = async (content: string) => {
    press("Importar backup");
    press("Escolher o arquivo");
    const file = new File([content], "tapdeck-backup.json", { type: "application/json" });
    // O jsdom não implementa a leitura do arquivo.
    file.text = async () => content;
    fireEvent.change(screen.getByLabelText("Importar um backup"), { target: { files: [file] } });
  };

  it("exports a file that can be imported again", async () => {
    const { api, state } = await openSettings();
    const files: Blob[] = [];
    URL.createObjectURL = (blob) => {
      files.push(blob as Blob);
      return "blob:backup";
    };
    URL.revokeObjectURL = () => {};
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    press("Exportar backup");
    expect(click).toHaveBeenCalledOnce();
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(files[0]!);
    });

    state.layout.pages = state.layout.pages.slice(0, 1);
    await choose(text);

    expect(await screen.findByText("Backup importado")).toBeInTheDocument();
    expect(api.importDeck).toHaveBeenCalledWith({
      version: 2,
      pages: DEFAULT_LAYOUT.pages,
      customButtons: [],
      favorites: [],
    });
  });

  it.each(["not json", '{"version":2,"pages":[]}', "{}"])("refuses %s", async (content) => {
    const { api } = await openSettings();
    await choose(content);
    // Os avisos dos casos anteriores continuam na tela por alguns segundos.
    const alerts = await screen.findAllByText("Este arquivo não é um backup do Tapdeck");
    expect(alerts).not.toHaveLength(0);
    expect(api.importDeck).not.toHaveBeenCalled();
  });
});
