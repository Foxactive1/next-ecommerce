import { GridTileImage } from "components/grid/tile";
import Footer from "components/layout/footer";
import { Gallery } from "components/product/gallery";
import { ProductDescription } from "components/product/product-description";
import { HIDDEN_PRODUCT_TAG } from "lib/constants";
import { getProduct, getProductRecommendations } from "lib/shopify";
import type { Image } from "lib/shopify/types";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export async function generateMetadata(props: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  const product = await getProduct(params.handle);
  if (!product) return notFound();

  const { url, width, height, altText: alt } = product.featuredImage || {};
  const indexable = !product.tags.includes(HIDDEN_PRODUCT_TAG);

  return {
    title: product.seo.title || product.title,
    description: product.seo.description || product.description,
    robots: {
      index: indexable,
      follow: indexable,
      googleBot: { index: indexable, follow: indexable },
    },
    openGraph: url ? { images: [{ url, width, height, alt }] } : null,
  };
}

async function ProductDetail({ paramsPromise }: { paramsPromise: Promise<{ handle: string }> }) {
  const params = await paramsPromise;
  const product = await getProduct(params.handle);
  if (!product) return notFound();

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: product.images.map((image) => image.url),
    offers: {
      "@type": "AggregateOffer",
      availability: product.availableForSale
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      priceCurrency: product.priceRange.minVariantPrice.currencyCode,
      highPrice: product.priceRange.maxVariantPrice.amount,
      lowPrice: product.priceRange.minVariantPrice.amount,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <main className="mx-auto max-w-(--breakpoint-2xl) px-4 pt-6 pb-12 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-sm text-neutral-500">
          <Link href="/" className="transition hover:text-[var(--sw-brand)]">
            Início
          </Link>
          <span className="mx-2">/</span>
          <span className="text-neutral-800 dark:text-neutral-200">
            {product.categoryName || "Produtos"}
          </span>
          <span className="mx-2">/</span>
          <span aria-current="page" className="font-medium text-neutral-900 dark:text-white">
            {product.title}
          </span>
        </nav>

        <section className="grid gap-8 rounded-3xl border border-neutral-200/80 bg-white p-4 shadow-sm sm:p-6 lg:grid-cols-2 lg:gap-12 lg:p-9 dark:border-neutral-800 dark:bg-neutral-950">
          <div className="min-w-0">
            <Suspense
              fallback={
                <div className="aspect-square w-full animate-pulse rounded-2xl bg-neutral-100 dark:bg-neutral-900" />
              }
            >
              <Gallery
                images={product.images
                  .slice(0, 8)
                  .map((image: Image) => ({
                    src: image.url,
                    altText: image.altText || product.title,
                  }))}
              />
            </Suspense>
          </div>
          <div className="flex min-w-0 flex-col justify-center py-2 lg:py-5">
            {product.storeName ? (
              <p className="mb-3 text-sm font-semibold tracking-[0.14em] text-[var(--sw-brand)] uppercase">
                {product.storeName}
              </p>
            ) : null}
            <Suspense
              fallback={
                <div className="h-72 animate-pulse rounded-xl bg-neutral-100 dark:bg-neutral-900" />
              }
            >
              <ProductDescription product={product} />
            </Suspense>
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-neutral-200 pt-5 text-sm dark:border-neutral-800">
              <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-900">
                <p className="text-xs text-neutral-500">Disponibilidade</p>
                <p
                  className={
                    product.availableForSale
                      ? "mt-1 font-semibold text-emerald-600"
                      : "mt-1 font-semibold text-red-500"
                  }
                >
                  {product.availableForSale ? "Disponível para compra" : "Indisponível no momento"}
                </p>
              </div>
              {typeof product.stock === "number" ? (
                <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-900">
                  <p className="text-xs text-neutral-500">Estoque</p>
                  <p className="mt-1 font-semibold text-neutral-900 dark:text-white">
                    {product.stock > 0 ? `${product.stock} unidade(s)` : "Consulte a loja"}
                  </p>
                </div>
              ) : (
                <div className="rounded-xl bg-neutral-50 p-3 dark:bg-neutral-900">
                  <p className="text-xs text-neutral-500">Compra</p>
                  <p className="mt-1 font-semibold text-neutral-900 dark:text-white">
                    Compra segura na SyncroWay
                  </p>
                </div>
              )}
            </div>
            <p className="mt-4 text-xs leading-5 text-neutral-500">
              As opções, valores e disponibilidade podem variar conforme a seleção do produto e a
              loja anunciante.
            </p>
          </div>
        </section>
        <Suspense fallback={null}>
          <RelatedProducts id={product.id} />
        </Suspense>
      </main>
    </>
  );
}

export default function ProductPage(props: { params: Promise<{ handle: string }> }) {
  return (
    <>
      <Suspense
        fallback={
          <div className="mx-auto max-w-(--breakpoint-2xl) px-4 py-8">
            <div className="h-[420px] w-full animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
          </div>
        }
      >
        <ProductDetail paramsPromise={props.params} />
      </Suspense>
      <Footer />
    </>
  );
}

async function RelatedProducts({ id }: { id: string }) {
  const relatedProducts = await getProductRecommendations(id);
  if (!relatedProducts.length) return null;
  return (
    <section className="py-12">
      <div className="mb-5 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-[var(--sw-brand)] uppercase">
            Continue explorando
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
            Você também pode gostar
          </h2>
        </div>
      </div>
      <ul className="flex w-full gap-4 overflow-x-auto pb-3">
        {relatedProducts.map((product) => (
          <li key={product.id || product.handle} className="w-44 flex-none sm:w-52">
            <Link className="block" href={`/product/${product.handle}`} prefetch={true}>
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-neutral-100 dark:bg-neutral-900">
                <GridTileImage
                  alt={product.title}
                  label={{
                    title: product.title,
                    amount: product.priceRange.maxVariantPrice.amount,
                    currencyCode: product.priceRange.maxVariantPrice.currencyCode,
                  }}
                  src={product.featuredImage?.url}
                  fill
                  sizes="(min-width: 640px) 208px, 176px"
                />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
