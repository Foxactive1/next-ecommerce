import { TAGS } from "lib/constants";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { Cart, Collection, Menu, Page, Product } from "./types";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "https://api.syncroway.com.br").replace(
  /\/+$/,
  "",
);

const CART_COOKIE = "sw_cart";

export interface SyncroWayCategory {
  id: number;
  name: string;
  slug: string;
  icon?: string | null;
  kind?: "product" | "service" | "both" | string;
}

export interface SyncroWayStore {
  id: number | string;
  name?: string;
  title?: string;
  slug?: string;
  description?: string;
}

function extractList<T>(payload: unknown, keys: string[]): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) {
        return obj[key] as T[];
      }
    }
    if (obj.data && typeof obj.data === "object") {
      const nested = obj.data as Record<string, unknown>;
      for (const key of keys) {
        if (Array.isArray(nested[key])) {
          return nested[key] as T[];
        }
      }
      if (Array.isArray(obj.data)) {
        return obj.data as T[];
      }
    }
  }
  return [];
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function syncrowayFetch<T>(path: string, init?: RequestInit): Promise<T | null> {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${API_BASE_URL}${cleanPath}`;

  const headers = new Headers(init?.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const res = await fetch(url, {
      ...init,
      headers,
    });

    if (!res.ok) {
      const errorBody = await res.text();
      console.error(`SyncroWay API error [${res.status}] on ${url}: ${errorBody}`);
      return null;
    }

    return (await res.json()) as T;
  } catch (err) {
    console.error(`SyncroWay fetch failed on ${url}:`, err);
    return null;
  }
}

function mapProduct(
  raw: Record<string, unknown>,
  categoriesById: Map<string, SyncroWayCategory>,
  kindLabel: "product" | "service" = "product",
): Product {
  const id = String(raw.id ?? raw.uuid ?? raw.slug ?? crypto.randomUUID());
  const title = String(raw.name ?? raw.title ?? raw.nome ?? "Item SyncroWay");
  const sku = raw.sku ? String(raw.sku) : id;
  const handle = String(raw.handle ?? raw.slug ?? `${slugify(title)}-${id}`);
  const description = String(raw.description ?? raw.descricao ?? raw.summary ?? "");
  const rawPrice = raw.price ?? raw.preco ?? raw.amount ?? raw.unit_price ?? "0.00";
  const amount = Number(String(rawPrice).replace(",", "."));
  const formattedAmount = Number.isFinite(amount) ? amount.toFixed(2) : "0.00";
  const currencyCode = String(raw.currency ?? raw.currency_code ?? "BRL");

  const imageUrl =
    typeof raw.image_url === "string" && raw.image_url.trim().length > 0
      ? raw.image_url.trim()
      : "";

  const images = imageUrl
    ? [
        {
          url: imageUrl,
          altText: title,
          width: 800,
          height: 800,
        },
      ]
    : [];

  const rawStock = raw.stock ?? raw.estoque;\n  const parsedStock = rawStock == null ? undefined : Number(rawStock);\n  const stock = parsedStock !== undefined && Number.isFinite(parsedStock) ? parsedStock : undefined;
  const available =
    kindLabel === "service"
      ? true
      : typeof raw.availableForSale === "boolean"
        ? raw.availableForSale
        : raw.stock_status === "out_of_stock"
          ? false
          : stock !== undefined\n          ? stock > 0\n          : raw.stock_status === "in_stock"\n            ? true\n            : false;

  const storeName = raw.store_name ? String(raw.store_name) : "";
  const rawCategoryId = raw.category_id != null ? String(raw.category_id) : "";
  const matchedCategory = rawCategoryId ? categoriesById.get(rawCategoryId) : undefined;

  const categorySlug = matchedCategory?.slug || "";
  const categoryName = matchedCategory?.name || "";
  const tags = [
    kindLabel,
    categorySlug,
    categoryName,
    rawCategoryId ? `cat-${rawCategoryId}` : "",
    raw.store_id != null ? `store-id-${String(raw.store_id)}` : "",
    storeName,
    sku,
  ].filter(Boolean);

  return {
    id,
    handle,
    availableForSale: available,
    title,
    storeName: storeName || undefined,
    categoryName: categoryName || undefined,
    stock,
    description,
    descriptionHtml: String(raw.descriptionHtml ?? raw.description_html ?? description),
    options: Array.isArray(raw.options) ? (raw.options as Product["options"]) : [],
    priceRange: {
      minVariantPrice: { amount: formattedAmount, currencyCode },
      maxVariantPrice: { amount: formattedAmount, currencyCode },
    },
    variants: [
      {
        id: `${id}-default`,
        title: storeName || "Padrão",
        availableForSale: available,
        selectedOptions: storeName ? [{ name: "Loja", value: storeName }] : [],
        price: {
          amount: formattedAmount,
          currencyCode,
        },
      },
    ],
    featuredImage: images[0] ?? {
      url: "",
      altText: title,
      width: 800,
      height: 800,
    },
    images,
    seo: {
      title: String(raw.seoTitle ?? title),
      description: String(raw.seoDescription ?? description),
    },
    tags,
    updatedAt: String(raw.updatedAt ?? raw.updated_at ?? "2026-01-01T00:00:00.000Z"),
  };
}

function mapCategoryToCollection(raw: SyncroWayCategory): Collection {
  const title = String(raw.name || "Categoria");
  const handle = String(raw.slug || slugify(title));
  const kindText = raw.kind ? ` (${raw.kind})` : "";
  const description = `${title}${kindText}`;

  return {
    handle,
    title,
    description,
    kind: raw.kind,
    seo: {
      title,
      description,
    },
    path: `/search/${handle}`,
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function mapServiceToPage(raw: Record<string, unknown>): Page {
  const title = String(raw.title ?? raw.name ?? raw.nome ?? "Serviço");
  const handle = String(raw.handle ?? raw.slug ?? slugify(title));
  const body = String(raw.description ?? raw.descricao ?? raw.body ?? raw.content ?? "");

  return {
    id: String(raw.id ?? handle),
    title,
    handle,
    body,
    bodySummary: body.slice(0, 160),
    seo: {
      title,
      description: body.slice(0, 160),
    },
    createdAt: String(raw.createdAt ?? raw.created_at ?? "2026-01-01T00:00:00.000Z"),
    updatedAt: String(raw.updatedAt ?? raw.updated_at ?? "2026-01-01T00:00:00.000Z"),
  };
}

async function fetchCategoriesMap(): Promise<{
  list: SyncroWayCategory[];
  byId: Map<string, SyncroWayCategory>;
}> {
  const payload = await syncrowayFetch<unknown>("/api/categories");
  const list = extractList<SyncroWayCategory>(payload, [
    "categories",
    "collections",
    "items",
    "results",
  ]);
  const byId = new Map<string, SyncroWayCategory>();
  for (const cat of list) {
    if (cat && cat.id != null) {
      byId.set(String(cat.id), cat);
    }
  }
  return { list, byId };
}

export async function getStores(): Promise<SyncroWayStore[]> {
  "use cache";
  cacheTag(TAGS.collections);
  cacheLife("minutes");

  const payload = await syncrowayFetch<unknown>("/api/stores");
  return extractList<SyncroWayStore>(payload, ["stores", "items", "results"]);
}

export async function getProducts({
  query,
  reverse,
  sortKey,
}: {
  query?: string;
  reverse?: boolean;
  sortKey?: string;
}): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("minutes");

  const [{ byId }, productsPayload] = await Promise.all([
    fetchCategoriesMap(),
    syncrowayFetch<unknown>(
      query?.trim() ? `/api/products?q=${encodeURIComponent(query.trim())}` : "/api/products",
    ),
  ]);

  const rawProducts = extractList<Record<string, unknown>>(productsPayload, [
    "products",
    "items",
    "results",
  ]);

  // Serviços usam o fluxo de agendamento e nunca entram no carrinho de produtos.
  let products = rawProducts.map((item) => mapProduct(item, byId, "product"));

  if (query && query.trim().length > 0) {
    const q = query.trim().toLowerCase();
    products = products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }

  if (sortKey === "PRICE") {
    products.sort(
      (a, b) =>
        Number(a.priceRange.minVariantPrice.amount) - Number(b.priceRange.minVariantPrice.amount),
    );
  } else if (sortKey === "CREATED_AT" || sortKey === "CREATED") {
    products.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  }

  if (reverse) {
    products.reverse();
  }

  return products;
}

export async function getProduct(handle: string): Promise<Product | undefined> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("minutes");

  const products = await getProducts({});
  return products.find((p) => p.handle === handle || p.id === handle);
}

export async function getProductRecommendations(productId: string): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("minutes");

  const products = await getProducts({});
  return products.filter((p) => p.id !== productId).slice(0, 4);
}

export async function getCollections(): Promise<Collection[]> {
  "use cache";
  cacheTag(TAGS.collections);
  cacheLife("minutes");

  const allCollection: Collection = {
    handle: "",
    title: "All",
    description: "All products and services",
    seo: {
      title: "All",
      description: "All products and services",
    },
    path: "/search",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };

  const { list } = await fetchCategoriesMap();
  const mapped = list.map(mapCategoryToCollection);
  return [allCollection, ...mapped];
}

export async function getCollection(handle: string): Promise<Collection | undefined> {
  "use cache";
  cacheTag(TAGS.collections);
  cacheLife("minutes");

  const collections = await getCollections();
  return collections.find((c) => c.handle === handle);
}

export async function getCollectionProducts({
  collection,
  reverse,
  sortKey,
  query,
}: {
  collection: string;
  reverse?: boolean;
  sortKey?: string;
  query?: string;
}): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.collections, TAGS.products);
  cacheLife("minutes");

  const products = await getProducts({ reverse, sortKey, query });
  if (!collection || collection === "") {
    return products;
  }

  const target = collection.toLowerCase();
  return products.filter((p) =>
    p.tags.some((tag) => slugify(tag) === target || tag.toLowerCase() === target),
  );
}

export async function getMenu(_handle: string): Promise<Menu[]> {
  "use cache";
  cacheTag(TAGS.collections);
  cacheLife("minutes");

  const categories = await getCollections();
  return categories
    .filter((c) => c.handle !== "")
    .slice(0, 6)
    .map((c) => ({
      title: c.title,
      path: c.path,
    }));
}

export async function getServices(): Promise<Page[]> {
  "use cache";
  cacheTag(TAGS.collections);
  cacheLife("minutes");

  const payload = await syncrowayFetch<unknown>("/api/services");
  const rawServices = extractList<Record<string, unknown>>(payload, [
    "services",
    "items",
    "results",
  ]);

  return rawServices.map(mapServiceToPage);
}

export async function getPage(handle: string): Promise<Page | undefined> {
  const services = await getServices();
  return services.find((s) => s.handle === handle || s.id === handle);
}

export async function getPages(): Promise<Page[]> {
  return getServices();
}

// ─── Carrinho Persistente em Cookie ──────────────────────────────────────────

function buildCartFromLines(lines: Cart["lines"]): Cart {
  const totalQuantity = lines.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = lines.reduce((sum, item) => sum + Number(item.cost.totalAmount.amount), 0);

  return {
    id: "local-syncroway-cart",
    checkoutUrl: "/checkout",
    totalQuantity,
    lines,
    cost: {
      subtotalAmount: { amount: totalAmount.toFixed(2), currencyCode: "BRL" },
      totalAmount: { amount: totalAmount.toFixed(2), currencyCode: "BRL" },
      totalTaxAmount: { amount: "0.00", currencyCode: "BRL" },
    },
  };
}

async function readCookieCart(): Promise<Cart> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(CART_COOKIE)?.value;
  if (!raw) {
    return buildCartFromLines([]);
  }
  try {
    const parsed = JSON.parse(raw) as Cart["lines"];
    return buildCartFromLines(Array.isArray(parsed) ? parsed : []);
  } catch {
    return buildCartFromLines([]);
  }
}

async function writeCookieCart(lines: Cart["lines"]): Promise<Cart> {
  const cookieStore = await cookies();
  cookieStore.set(CART_COOKIE, JSON.stringify(lines), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
  });
  return buildCartFromLines(lines);
}

export async function createCart(): Promise<Cart | undefined> {
  return readCookieCart();
}

export async function getCart(): Promise<Cart | undefined> {
  return readCookieCart();
}

export async function addToCart(
  lines: { merchandiseId: string; quantity: number }[],
): Promise<Cart | undefined> {
  const current = await readCookieCart();
  const products = await getProducts({});
  const nextLines = [...current.lines];

  for (const line of lines) {
    const product = products.find(
      (p) =>
        p.variants.some((v) => v.id === line.merchandiseId) ||
        `${p.id}-default` === line.merchandiseId ||
        p.id === line.merchandiseId,
    );
    if (!product) continue;

    const variant =
      product.variants.find((v) => v.id === line.merchandiseId) || product.variants[0];
    if (!variant) continue;

    const existingIdx = nextLines.findIndex((item) => item.merchandise.id === variant.id);

    if (existingIdx >= 0) {
      const existing = nextLines[existingIdx]!;
      const newQty = existing.quantity + line.quantity;
      const unitPrice = Number(variant.price.amount);
      nextLines[existingIdx] = {
        ...existing,
        quantity: newQty,
        cost: {
          totalAmount: {
            amount: (unitPrice * newQty).toFixed(2),
            currencyCode: "BRL",
          },
        },
      };
    } else {
      const unitPrice = Number(variant.price.amount);
      nextLines.push({
        id: `${variant.id}-line`,
        quantity: line.quantity,
        cost: {
          totalAmount: {
            amount: (unitPrice * line.quantity).toFixed(2),
            currencyCode: "BRL",
          },
        },
        merchandise: {
          id: variant.id,
          title: variant.title,
          selectedOptions: variant.selectedOptions,
          product: {
            id: product.id,
            handle: product.handle,
            title: product.title,
            featuredImage: product.featuredImage,
          },
        },
      });
    }
  }

  return writeCookieCart(nextLines);
}

export async function updateCart(
  lines: { id: string; merchandiseId: string; quantity: number }[],
): Promise<Cart | undefined> {
  const current = await readCookieCart();
  let nextLines = [...current.lines];

  for (const line of lines) {
    if (line.quantity <= 0) {
      nextLines = nextLines.filter(
        (item) => item.id !== line.id && item.merchandise.id !== line.merchandiseId,
      );
    } else {
      nextLines = nextLines.map((item) => {
        if (item.id !== line.id && item.merchandise.id !== line.merchandiseId) {
          return item;
        }
        const unitPrice = Number(item.cost.totalAmount.amount) / Math.max(item.quantity, 1);
        return {
          ...item,
          quantity: line.quantity,
          cost: {
            totalAmount: {
              amount: (unitPrice * line.quantity).toFixed(2),
              currencyCode: "BRL",
            },
          },
        };
      });
    }
  }

  return writeCookieCart(nextLines);
}

export async function removeFromCart(lineIds: string[]): Promise<Cart | undefined> {
  const current = await readCookieCart();
  const nextLines = current.lines.filter(
    (item) => !lineIds.includes(item.id || "") && !lineIds.includes(item.merchandise.id),
  );
  return writeCookieCart(nextLines);
}

export async function revalidate(req: NextRequest): Promise<NextResponse> {
  const secret = req.nextUrl.searchParams.get("secret");

  if (
    process.env.SHOPIFY_REVALIDATION_SECRET &&
    secret !== process.env.SHOPIFY_REVALIDATION_SECRET
  ) {
    return NextResponse.json({ status: 401 });
  }

  revalidateTag(TAGS.collections, "seconds");
  revalidateTag(TAGS.products, "seconds");

  return NextResponse.json({ status: 200, revalidated: true, now: Date.now() });
}
