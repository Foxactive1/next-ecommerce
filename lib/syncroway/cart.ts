import { getAccessToken } from "lib/syncroway/auth";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "https://api.syncroway.com.br").replace(
  /\/+$/,
  "",
);

type LocalCartLine = {
  quantity: number;
  merchandise: {
    id: string;
    product: { id: string; title: string; tags?: string[] };
  };
};

type BackendCartItem = {
  id: number;
  product_id: number | null;
  service_id?: number | null;
  quantity: number;
};

export type BackendCartStore = {
  store_id: number;
  store_name: string;
  subtotal: string | number;
  delivery_fee: string | number;
};

export type BackendCart = {
  items?: BackendCartItem[];
  stores?: BackendCartStore[];
  subtotal?: string | number;
  delivery_fee?: string | number;
  total?: string | number;
};

async function request<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(API_BASE + "/api" + path, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
      ...init.headers,
    },
    cache: "no-store",
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      body?.error || body?.message || "Falha na API SyncroWay (" + response.status + ")",
    );
  }
  return body as T;
}

function normalizeLines(lines: LocalCartLine[]) {
  const storeIds = new Set<string>();
  const normalized = lines.map((line) => {
    const productId = Number(line.merchandise.product.id);
    if (!Number.isSafeInteger(productId) || productId <= 0) {
      throw new Error("Produto inválido no carrinho: " + line.merchandise.product.title);
    }
    if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0) {
      throw new Error("Quantidade inválida: " + line.merchandise.product.title);
    }
    const storeTag = line.merchandise.product.tags?.find((tag) => tag.startsWith("store-id-"));
    if (!storeTag) {
      throw new Error(
        "Não foi possível identificar a loja de " +
          line.merchandise.product.title +
          ". Atualize o catálogo e tente novamente.",
      );
    }
    storeIds.add(storeTag.slice("store-id-".length));
    return { product_id: productId, quantity: line.quantity };
  });

  if (storeIds.size > 1) {
    throw new Error(
      "A SyncroWay permite um estabelecimento por carrinho. Remova os produtos de outras lojas antes de continuar.",
    );
  }
  return normalized;
}

async function readCart(token: string) {
  return request<BackendCart>("/cart", token);
}

async function clearBackendCart(items: BackendCartItem[], token: string) {
  for (const item of items) {
    await request("/cart/items/" + item.id, token, { method: "DELETE" });
  }
}

async function addBackendItems(items: { product_id: number; quantity: number }[], token: string) {
  for (const item of items) {
    await request("/cart/items", token, {
      method: "POST",
      body: JSON.stringify(item),
    });
  }
}

/**
 * Sincroniza o carrinho do storefront com o carrinho persistido na API.
 * Valida IDs, quantidades e loja antes de modificar o carrinho remoto.
 * Se a substituição falhar, tenta restaurar os itens anteriores.
 */
export async function syncCartToBackend(
  lines: LocalCartLine[],
  suppliedToken?: string,
): Promise<BackendCart> {
  const token = suppliedToken?.trim() || getAccessToken();
  if (!token) throw new Error("Faça login para sincronizar o carrinho com a SyncroWay.");

  const desiredItems = normalizeLines(lines);
  const currentCart = await readCart(token);
  const currentItems = currentCart.items || [];

  if (currentItems.some((item) => item.service_id || !item.product_id)) {
    throw new Error(
      "Seu carrinho da SyncroWay contém serviços. Serviços devem ser contratados pelo fluxo de agendamento.",
    );
  }

  const sameCart =
    currentItems.length === desiredItems.length &&
    desiredItems.every((desired) =>
      currentItems.some(
        (current) =>
          current.product_id === desired.product_id && current.quantity === desired.quantity,
      ),
    );
  if (sameCart) return currentCart;

  await clearBackendCart(currentItems, token);
  try {
    await addBackendItems(desiredItems, token);
  } catch (error) {
    try {
      const partialCart = await readCart(token);
      await clearBackendCart(partialCart.items || [], token);
      await addBackendItems(
        currentItems.map((item) => ({
          product_id: Number(item.product_id),
          quantity: item.quantity,
        })),
        token,
      );
    } catch {
      throw new Error(
        "Não foi possível sincronizar o carrinho e a restauração automática também falhou. Confira o carrinho antes de tentar novamente.",
      );
    }
    throw error;
  }

  return readCart(token);
}
