import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/api-error";
import { createFakeServer, FAKE_PIN } from "./fake-api";
import { renderApp } from "./render-app";

const LOGGED_OUT = { configured: true, authenticated: false };
const FIRST_USE = { configured: false, authenticated: false };

const fill = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("login", () => {
  it("opens the app with the right PIN, without loading the deck before that", async () => {
    const { server } = await renderApp("/", createFakeServer({ auth: LOGGED_OUT }));
    await screen.findByRole("heading", { name: "Entre com o seu PIN" });
    expect(server.api.getLayout).not.toHaveBeenCalled();

    fill("PIN", FAKE_PIN);
    press("Entrar");

    expect(await screen.findByText("Últimas ações")).toBeInTheDocument();
  });

  it("refuses a wrong PIN and clears the field", async () => {
    await renderApp("/", createFakeServer({ auth: LOGGED_OUT }));
    await screen.findByRole("heading", { name: "Entre com o seu PIN" });
    fill("PIN", "999999");
    press("Entrar");
    expect(await screen.findByRole("alert")).toHaveTextContent("PIN incorreto.");
    expect(screen.getByLabelText("PIN")).toHaveValue("");
  });

  it("says how long to wait after too many attempts", async () => {
    const { server } = await renderApp("/", createFakeServer({ auth: LOGGED_OUT }));
    await screen.findByRole("heading", { name: "Entre com o seu PIN" });
    server.api.login.mockRejectedValue(new ApiError("RATE_LIMITED", { retryAfterSeconds: 90 }));
    fill("PIN", "999999");
    press("Entrar");
    expect(await screen.findByRole("alert")).toHaveTextContent("Aguarde 2 min");
  });

  it("does not send a PIN outside the accepted format", async () => {
    const { server } = await renderApp("/", createFakeServer({ auth: LOGGED_OUT }));
    await screen.findByRole("heading", { name: "Entre com o seu PIN" });
    fill("PIN", "123");
    press("Entrar");
    expect(await screen.findByRole("alert")).toHaveTextContent("Use de 6 a 12 números.");
    expect(server.api.login).not.toHaveBeenCalled();
  });

  it("goes back to the login when the server ends the session", async () => {
    const { server } = await renderApp("/");
    await screen.findByText("Últimas ações");
    server.state.auth = LOGGED_OUT;
    server.api.listActivity.mockRejectedValue(new ApiError("UNAUTHORIZED"));
    server.emit((listener) => listener.onActivity());
    expect(await screen.findByRole("heading", { name: "Entre com o seu PIN" })).toBeInTheDocument();
  });
});

describe("first use", () => {
  it("creates the PIN only when both fields match", async () => {
    const { server } = await renderApp("/", createFakeServer({ auth: FIRST_USE }));
    await screen.findByRole("heading", { name: "Crie o seu PIN" });
    fill("Novo PIN", FAKE_PIN);
    fill("Repita o PIN", "654321");
    press("Criar PIN e entrar");
    expect(await screen.findByRole("alert")).toHaveTextContent("precisam ser iguais");
    expect(server.api.setupPin).not.toHaveBeenCalled();

    fill("Repita o PIN", FAKE_PIN);
    press("Criar PIN e entrar");
    expect(await screen.findByText("Últimas ações")).toBeInTheDocument();
    expect(server.api.setupPin).toHaveBeenCalledWith({ pin: FAKE_PIN });
  });

  it("explains that the PIN is created on the PC itself", async () => {
    const { server } = await renderApp("/", createFakeServer({ auth: FIRST_USE }));
    await screen.findByRole("heading", { name: "Crie o seu PIN" });
    server.api.setupPin.mockRejectedValue(new ApiError("FORBIDDEN"));
    fill("Novo PIN", FAKE_PIN);
    fill("Repita o PIN", FAKE_PIN);
    press("Criar PIN e entrar");
    expect(await screen.findByRole("alert")).toHaveTextContent("no próprio PC");
  });
});

describe("server turned off", () => {
  it("explains what to do and opens the app when it comes back", async () => {
    const server = createFakeServer();
    server.api.getState.mockRejectedValueOnce(new ApiError("UNREACHABLE"));
    await renderApp("/", server);
    await screen.findByRole("heading", { name: "O servidor do Tapdeck não respondeu" });
    press("Tentar de novo");
    expect(await screen.findByText("Últimas ações")).toBeInTheDocument();
  });

  it("offers to try again when only the deck fails to load", async () => {
    const server = createFakeServer();
    server.api.getLayout.mockRejectedValueOnce(new ApiError("INTERNAL_ERROR"));
    server.services.subscribe = () => () => {};
    await renderApp("/", server);
    await screen.findByRole("heading", { name: "Não foi possível carregar o seu Deck" });
    press("Tentar de novo");
    await waitFor(() => expect(screen.getByText("Últimas ações")).toBeInTheDocument());
  });
});
