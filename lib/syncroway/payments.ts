import {
  AuthTokens,
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  saveAuthTokens,
} from "lib/syncroway/auth";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://syncroway.onrender.com"
).replace(/\/+$/, "");

export interface CheckoutOrderSummary {
  id: number;
  code: string;
  type: string;
  status: string;
  payment_status: string;
  payment_method: string;
  subtotal: string | number;
  delivery_fee: string | number;
  discount_amount: string | number;
  total: string | number;
  address: string | null;
}

export interface CheckoutResponse {
  id?: number;
  code?: string;
  status?: string;
  payment_status?: string;
  payment_method?: string;
  orders: CheckoutOrderSummary[];
  order_count: number;
  subtotal: string | number;
  delivery_fee: string | number;
  discount: string | number;
  total: string | number;
}

export interface OrderPaymentResponse {
  id: number;
  order_id: number;
  state: string;
  billing_type: "PIX" | "CREDIT_CARD" | string;
  amount: string | number;
  invoice_url: string | null;
  order_payment_status?: string;
}

export interface OrderPixResponse {
  payload: string | null;
  encodedImage: string | null;
  expirationDate: string | null;
}

export interface PublicConfigResponse {
  asaas_enabled: boolean;
  api_prefix: string;
}

let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const refreshToken = getRefreshToken().trim();
    if (!refreshToken) {
      return null;
    }

    try {
      const res = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
        cache: "no-store",
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.access_token) {
        return null;
      }

      const tokens: AuthTokens = {
        access_token: data.access_token,
        refresh_token: data.refresh_token || refreshToken,
      };
      saveAuthTokens(tokens);
      return tokens.access_token;
    } catch {
      return null;
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

async function apiRequest<T>(
  path: string,
  token?: string | null,
  init?: RequestInit,
  retryOn401 = true
): Promise<T> {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const explicitToken = (token ?? "").trim();
  const resolvedToken = explicitToken || getAccessToken();
  const url = `${API_BASE}${cleanPath}`;

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(resolvedToken ? { Authorization: `Bearer ${resolvedToken}` } : {}),
        ...init?.headers,
      },
      cache: "no-store",
    });
  } catch {
    throw new Error(
      `Falha de rede ou CORS ao conectar em ${url}. Verifique se a API está online e se a origem do Next.js está em CORS_ORIGINS.`
    );
  }

  if (res.status === 401 && retryOn401 && !explicitToken) {
    const renewedToken = await refreshAccessToken();
    if (renewedToken) {
      return apiRequest<T>(path, renewedToken, init, false);
    }
  }

  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    clearAuthTokens();
    throw new Error(
      data?.error || "Sessão expirada ou inválida. Faça login novamente."
    );
  }
  if (!res.ok) {
    throw new Error(data?.error || `Erro na API (${res.status})`);
  }
  return data as T;
}

export function getPublicConfig(): Promise<PublicConfigResponse> {
  return apiRequest<PublicConfigResponse>("/api/public-config");
}

export function submitCheckout(
  payload: {
    address: string;
    payment_method: "pix" | "card_online" | string;
    notes?: string;
    coupon_code?: string;
  },
  token?: string | null
): Promise<CheckoutResponse> {
  return apiRequest<CheckoutResponse>("/api/checkout", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createOrderPayment(
  orderId: number | string,
  token?: string | null,
  cpfCnpj?: string
): Promise<OrderPaymentResponse> {
  const digits = cpfCnpj ? cpfCnpj.replace(/\D/g, "") : "";
  return apiRequest<OrderPaymentResponse>(
    `/api/payments/orders/${orderId}`,
    token,
    {
      method: "POST",
      body: JSON.stringify(digits ? { cpf_cnpj: digits } : {}),
    }
  );
}

export function getOrderPayment(
  orderId: number | string,
  token?: string | null
): Promise<OrderPaymentResponse> {
  return apiRequest<OrderPaymentResponse>(
    `/api/payments/orders/${orderId}`,
    token,
    { method: "GET" }
  );
}

export function getOrderPix(
  orderId: number | string,
  token?: string | null
): Promise<OrderPixResponse> {
  return apiRequest<OrderPixResponse>(
    `/api/payments/orders/${orderId}/pix`,
    token,
    { method: "GET" }
  );
}