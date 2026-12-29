import type { Me } from "../types";
import { ApiError, request } from "./api";

const BASE = "auth/app/v1/auth";

/** Resultado de un paso: sesión iniciada, o falta escribir el código del correo. */
export type AuthResult = { token: string; needsCode: boolean };

async function step(
  path: string,
  body: object,
  token: string | null = null,
  pendingFlow = "verify_email",
): Promise<AuthResult> {
  try {
    const data = await request<any>(`${BASE}/${path}`, { method: "POST", body, token });
    return { token: data?.meta?.session_token ?? token, needsCode: false };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      const flows: any[] = error.body?.data?.flows ?? [];
      const nextToken = error.body?.meta?.session_token ?? token;
      if (nextToken && flows.some((f) => f.id === pendingFlow && f.is_pending)) {
        return { token: nextToken, needsCode: true };
      }
    }
    throw error;
  }
}

export const accounts = {
  signUp: (email: string, password: string) => step("signup", { email, password }),
  signIn: (email: string, password: string) => step("login", { email, password }),
  verifyEmail: (code: string, token: string) =>
    step("email/verify", { key: code.trim() }, token),
  requestReset: (email: string) =>
    step("password/request", { email }, null, "password_reset_by_code"),
  /** Un 401 significa que la contraseña cambió y ahora hay que entrar con ella. */
  async resetPassword(code: string, password: string, token: string) {
    try {
      const body = { key: code.trim(), password };
      await request(`${BASE}/password/reset`, { method: "POST", body, token });
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
    }
  },
  /** El servidor responde 401 al cerrar la sesión: es lo esperado. */
  async signOut(token: string) {
    await request(`${BASE}/session`, { method: "DELETE", token }).catch(() => {});
  },
  me: () => request<Me>("me/"),
  updateMe: (data: Partial<Pick<Me, "display_name" | "bio">>) =>
    request<Me>("me/", { method: "PATCH", body: data }),
};
