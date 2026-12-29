import Constants from "expo-constants";

const TIMEOUT_MS = 15_000;

/** En desarrollo se usa el mismo servidor que entrega la app (ver metro.config.js). */
function baseUrl() {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured) return configured;
  const host = Constants.expoConfig?.hostUri;
  if (host) return `http://${host}`;
  throw new Error("Falta EXPO_PUBLIC_API_URL.");
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: Record<string, string> = {},
    readonly body: any = null,
  ) {
    super(message);
  }
}

let sessionToken: string | null = null;
let onSessionExpired = () => {};

export function setSessionToken(token: string | null) {
  sessionToken = token;
}

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

function firstText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return firstText(value[0]);
  if (value && typeof value === "object") return firstText(Object.values(value)[0]);
  return "";
}

/** Une los dos formatos de error: el de cuentas (allauth) y el del resto de la API. */
function toError(status: number, body: any) {
  const fields: Record<string, string> = {};
  if (Array.isArray(body?.errors)) {
    for (const { param, message } of body.errors) fields[param ?? "form"] ??= message;
  } else if (body && typeof body === "object") {
    for (const [key, value] of Object.entries(body)) {
      if (key !== "status") fields[key] = firstText(value);
    }
  }
  const message =
    status === 429
      ? "Demasiados intentos. Espera un momento y prueba de nuevo."
      : status >= 500
        ? "El servidor tuvo un problema. Prueba de nuevo."
        : Object.values(fields).find(Boolean) || "No se pudo completar la acción.";
  return new ApiError(message, status, fields, body);
}

type Options = { method?: string; body?: unknown; token?: string | null };

export async function request<T>(
  path: string,
  { method = "GET", body, token = sessionToken }: Options = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  let data: any = null;
  try {
    response = await fetch(`${baseUrl()}/api/${path}`, {
      method,
      credentials: "omit",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { "X-Session-Token": token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // Una página de error que no es JSON se trata por su código de estado.
    }
  } catch {
    throw new ApiError("No hay conexión con SPOT. Revisa tu internet.", 0);
  } finally {
    clearTimeout(timer);
  }
  if (response.ok) return data as T;
  // Los endpoints de cuentas usan 401 para pedir el paso siguiente.
  if (response.status === 401 && token && !path.startsWith("auth/")) {
    onSessionExpired();
  }
  throw toError(response.status, data);
}
