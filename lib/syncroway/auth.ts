const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://api.syncroway.com.br"
).replace(/\/+$/, "");

export const ACCESS_TOKEN_KEY = "access_token";
export const REFRESH_TOKEN_KEY = "refresh_token";
export const USER_STORAGE_KEY = "syncroway_user";

export interface SyncroWayUser {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token?: string;
  user?: SyncroWayUser;
}

export function getAccessToken(): string {
  if (typeof window === "undefined") return "";
  return (
    window.localStorage.getItem(ACCESS_TOKEN_KEY) ||
    window.localStorage.getItem("syncroway_token") ||
    ""
  );
}

export function getRefreshToken(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(REFRESH_TOKEN_KEY) || "";
}

export function getStoredUser(): SyncroWayUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SyncroWayUser) : null;
  } catch {
    return null;
  }
}

export function saveAuthTokens(tokens: AuthTokens): void {
  if (typeof window === "undefined") return;
  if (tokens.access_token) {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
  }
  if (tokens.refresh_token) {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
  }
  if (tokens.user) {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(tokens.user));
  }
}

export function clearAuthTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.localStorage.removeItem("syncroway_token");
}

async function postAuth(path: string, body: Record<string, unknown>): Promise<AuthTokens> {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE}${cleanPath}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new Error(
      `Falha de rede ou CORS ao conectar em ${url}. Verifique se a API está online.`
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || data?.message || `Erro na autenticação (${res.status})`);
  }

  const accessToken = data?.access_token || data?.token || "";
  if (!accessToken) {
    throw new Error("A API não retornou access_token.");
  }

  const session: AuthTokens = {
    access_token: accessToken,
    refresh_token: data?.refresh_token,
    user: data?.user,
  };
  saveAuthTokens(session);
  return session;
}

export function loginRequest(email: string, password: string): Promise<AuthTokens> {
  return postAuth("/api/auth/login", {
    email: email.trim().toLowerCase(),
    password,
  });
}

export function registerRequest(payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<AuthTokens> {
  return postAuth("/api/auth/register", {
    name: payload.name.trim(),
    email: payload.email.trim().toLowerCase(),
    password: payload.password,
    phone: payload.phone?.trim() || null,
  });
}

export async function getMeRequest(): Promise<SyncroWayUser | null> {
  const token = getAccessToken();
  if (!token) return null;

  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.id) {
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data));
      return data as SyncroWayUser;
    }
    return null;
  } catch {
    return null;
  }
}

export async function logoutRequest(): Promise<void> {
  const accessToken = getAccessToken();
  const refreshToken = getRefreshToken();

  try {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(refreshToken ? { refresh_token: refreshToken } : {}),
      cache: "no-store",
    });
  } catch {
    // Mesmo se a rede falhar, limpa a sessão local abaixo.
  } finally {
    clearAuthTokens();
  }
}