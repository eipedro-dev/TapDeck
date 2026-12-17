import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/api-error";
import { ANA, createFakeServer, INVITE, PASSWORD } from "./fake-api";
import { renderApp } from "./render-app";

const signedOut = () => createFakeServer({ account: null });

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const heading = (name: string) => screen.findByRole("heading", { name });
const LOGIN = "Entre na sua conta";

const login = (email = ANA.email, password = PASSWORD) => {
  fill("E-mail", email);
  fill("Senha", password);
  press("Entrar");
};

describe("login", () => {
  it.each(["/", "/deck", "/configuracoes", "/dispositivos", "/vincular"])(
    "protects %s without loading anything from the account",
    async (path) => {
      const { server } = await renderApp(path, signedOut());
      await heading(LOGIN);
      expect(server.api.getLayout).not.toHaveBeenCalled();
      expect(server.api.listPcs).not.toHaveBeenCalled();
    },
  );

  it("opens the page that was asked for", async () => {
    const { router } = await renderApp("/configuracoes", signedOut());
    await heading(LOGIN);

    login();

    await heading("Do seu jeito, sem complicação");
    expect(router.state.location.pathname).toBe("/configuracoes");
  });

  it("goes from the login page to the home page", async () => {
    const { router } = await renderApp("/entrar", signedOut());
    await heading(LOGIN);

    login();

    expect(await screen.findByText("Últimas ações")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
  });

  it("gives the same answer for a wrong e-mail and a wrong password", async () => {
    await renderApp("/", signedOut());
    await heading(LOGIN);

    login("outra@example.com");
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos.");
    expect(screen.getByLabelText("Senha")).toHaveValue("");

    login(ANA.email, "errada");
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos.");
  });

  it("says how long to wait after too many attempts", async () => {
    const { server } = await renderApp("/", signedOut());
    await heading(LOGIN);
    server.api.login.mockRejectedValue(new ApiError("RATE_LIMITED", { retryAfterSeconds: 90 }));

    login();

    expect(await screen.findByRole("alert")).toHaveTextContent("Aguarde 2 min");
  });

  it("does not send an incomplete form", async () => {
    const { server } = await renderApp("/", signedOut());
    await heading(LOGIN);

    login("ana", "");

    expect(await screen.findByText("Confira o e-mail.")).toBeInTheDocument();
    expect(screen.getByText("Digite a sua senha.")).toBeInTheDocument();
    expect(server.api.login).not.toHaveBeenCalled();
  });

  it("comes back when the cloud ends the session", async () => {
    const { server } = await renderApp("/");
    await screen.findByText("Últimas ações");
    server.state.account = null;
    server.api.listActivity.mockRejectedValue(new ApiError("UNAUTHORIZED"));

    act(() => server.emit((listener) => listener.onActivity()));

    expect(await heading(LOGIN)).toBeInTheDocument();
  });

  it("never shows to one account what another one had loaded", async () => {
    const { server } = await renderApp("/configuracoes");
    await heading("Do seu jeito, sem complicação");
    press("Sair");
    await heading(LOGIN);
    server.state.layout.pages[0]!.name = "Deck da Bia";
    server.api.login.mockResolvedValue({ ...ANA, id: "bia", name: "Bia" });
    server.api.getLayout.mockClear();

    login();

    await heading("Do seu jeito, sem complicação");
    expect(server.api.getLayout).toHaveBeenCalledTimes(1);
  });
});

describe("signup", () => {
  const LINK = `/cadastro#convite=${INVITE}`;
  const signup = (confirm = PASSWORD) => {
    fill("Nome", "Bia");
    fill("E-mail", "bia@example.com");
    fill("Senha", PASSWORD);
    fill("Repita a senha", confirm);
    press("Criar conta");
  };

  it("creates the account and shows the first steps", async () => {
    const { server, router } = await renderApp(LINK, signedOut());
    await heading("Crie a sua conta");

    signup("outra frase comprida");
    expect(await screen.findByRole("alert")).toHaveTextContent("precisam ser iguais");
    expect(server.api.signup).not.toHaveBeenCalled();

    signup();
    await heading("Perto. Local. Conectado.");
    expect(server.api.signup).toHaveBeenCalledWith({
      invite: INVITE,
      name: "Bia",
      email: "bia@example.com",
      password: PASSWORD,
    });
    // O convite não fica no endereço nem no histórico.
    expect(router.state.location.href).toBe("/dispositivos");
  });

  it("does not say whether it was the invite or the e-mail", async () => {
    const { server } = await renderApp(LINK, signedOut());
    await heading("Crie a sua conta");
    server.api.signup.mockRejectedValue(new ApiError("SIGNUP_REFUSED"));

    signup();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/convite pode ter vencido.*ou este e-mail já tem conta/);
  });

  it("explains that it needs an invite", async () => {
    await renderApp("/cadastro", signedOut());
    await heading("Falta o convite");
    expect(screen.queryByLabelText("Nome")).toBeNull();
  });
});

describe("forgotten password", () => {
  it("gives the same answer for any e-mail", async () => {
    const { server } = await renderApp("/recuperar", signedOut());
    await heading("Esqueceu a senha?");
    fill("E-mail", "ninguem@example.com");
    press("Enviar o link");

    await heading("Confira o seu e-mail");
    expect(server.api.requestPasswordReset).toHaveBeenCalledWith({ email: "ninguem@example.com" });
  });

  it("creates a new password with the link", async () => {
    const { server } = await renderApp("/nova-senha#codigo=um-codigo-de-teste-123", signedOut());
    await heading("Crie uma senha nova");
    fill("Nova senha", PASSWORD);
    fill("Repita a senha", PASSWORD);
    press("Trocar a senha");

    await heading("Senha trocada");
    expect(server.api.resetPassword).toHaveBeenCalledWith({
      token: "um-codigo-de-teste-123",
      password: PASSWORD,
    });
  });

  it("offers another link when this one is over", async () => {
    const { server } = await renderApp("/nova-senha#codigo=um-codigo-de-teste-123", signedOut());
    await heading("Crie uma senha nova");
    server.api.resetPassword.mockRejectedValue(new ApiError("RESET_LINK_INVALID"));
    fill("Nova senha", PASSWORD);
    fill("Repita a senha", PASSWORD);
    press("Trocar a senha");

    await heading("Este link já foi usado ou venceu.");
    expect(screen.getByRole("link", { name: "Pedir outro link" })).toHaveAttribute(
      "href",
      "/recuperar",
    );
  });

  it("does not open without a code", async () => {
    await renderApp("/nova-senha", signedOut());
    await heading("Este link já foi usado ou venceu.");
  });
});

it("shows the download page to anyone", async () => {
  const { server } = await renderApp("/baixar", signedOut());
  await heading("Baixar o Tapdeck");
  expect(screen.getByRole("link", { name: /Baixar o APK/ })).toHaveAttribute(
    "href",
    expect.stringMatching(/^https:\/\/github\.com\/.*\/tapdeck\.apk$/),
  );
  expect(screen.getByText(/fontes desconhecidas/)).toBeInTheDocument();
  expect(server.api.getAccount).not.toHaveBeenCalled();
});

describe("cloud out of reach", () => {
  it("explains what to do and opens the app when it comes back", async () => {
    const server = createFakeServer();
    server.api.getAccount.mockRejectedValueOnce(new ApiError("UNREACHABLE"));
    await renderApp("/", server);
    await heading("O Tapdeck não respondeu");
    press("Tentar de novo");
    expect(await screen.findByText("Últimas ações")).toBeInTheDocument();
  });

  it("offers to try again when only the deck fails to load", async () => {
    const server = createFakeServer();
    server.api.getLayout.mockRejectedValueOnce(new ApiError("INTERNAL_ERROR"));
    server.services.subscribe = () => () => {};
    await renderApp("/", server);
    await heading("Não foi possível carregar o seu Deck");
    press("Tentar de novo");
    await waitFor(() => expect(screen.getByText("Últimas ações")).toBeInTheDocument());
  });
});
