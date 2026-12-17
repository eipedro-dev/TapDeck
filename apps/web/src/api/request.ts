import { ApiErrorBody } from "@tapdeck/shared";
import type { z } from "zod";
import { ApiError } from "./api-error";

export type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

/** Faz o pedido e confere a resposta com o contrato. A sessão vai sozinha, no cookie. */
export async function request<T>(
  method: Method,
  path: string,
  schema: z.ZodType<T>,
  body?: object,
): Promise<T> {
  let response: Response;
  let content: unknown;
  try {
    response = await fetch(`/api${path}`, {
      method,
      ...(body && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    });
    const text = await response.text();
    content = text ? JSON.parse(text) : undefined;
  } catch {
    throw new ApiError("UNREACHABLE");
  }
  if (!response.ok) {
    const error = ApiErrorBody.safeParse(content);
    // Sem o corpo do contrato, quem respondeu não foi a nuvem: é a hospedagem avisando que ela
    // ainda está acordando ou, em desenvolvimento, o proxy do Vite dizendo que ela está desligada.
    throw error.success
      ? new ApiError(error.data.code, error.data.details)
      : new ApiError("UNREACHABLE");
  }
  return schema.parse(content);
}
