import { getAccessToken } from "lib/syncroway/auth";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "https://api.syncroway.com.br"
).replace(/\/+$/, "");

type LocalCartLine = {
  quantity: number;
  merchandise: {
    id: string;
    product: { id: string; title: string };
  };
};

type BackendCartItem = { id: number; product_id: number | null; quantity: number };

async function request<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}/api${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...init.headers,
    },
    cache: "no-store",
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(body?.error || body?.message || `Falha na API SyncroWay (${response.status})`);
  }
  return body as T;
}

/**
 * Sincroniza o carrinho visual do storefront com o carrinho persistido na API.
 * O backend é a fonte de verdade para preço, estoque, loja, frete e total.
 */
export async function syncCartToBackend(lines: LocalCartLine[], suppliedToken?: string): Promise<void> {
  const token = suppliedToken?.trim() || getAccessToken();
  if (!token) throw new Error("Faça login para sincronizar o carrinho com a SyncroWay.");

  const current = await request<{ items?: BackendCartItem[] }>("/cart", token);
  for (const item of current.items || []) {
    if (item.id) {
      await request("/cart/items/" + item.id, token, { method: "DELETE" });
    }
  }

  for (const line of lines) {
    const productId = Number.parseInt(line.merchandise.product.id, 10);
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      throw new Error(`Produto inválido no carrinho: ${line.merchandise.product.title}`);
    }
    await request("/cart/items", token, {
      method: "POST",
      body: JSON.stringify({ product_id: productId, quantity: line.quantity }),
    });
  }
}
