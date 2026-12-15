import Grid from "components/grid";
import Price from "components/price";
import { Product } from "lib/shopify/types";
import Image from "next/image";
import Link from "next/link";

function ProductCard({ product }: { product: Product }) {
  const hasImage = Boolean(product.featuredImage?.url);
  const isAvailable = product.availableForSale && (product.stock === undefined || product.stock > 0);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--sw-border)] bg-white shadow-[0_8px_28px_rgba(39,18,75,0.045)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(39,18,75,0.10)]">
      <Link
        href={`/product/${product.handle}`}
        prefetch
        className="relative block aspect-[4/3] overflow-hidden bg-[linear-gradient(145deg,#f7f3fc,#eee7fa)] p-4"
        aria-label={`Ver ${product.title}`}
      >
        {hasImage ? (
          <Image
            src={product.featuredImage.url}
            alt={product.featuredImage.altText || product.title}
            fill
            unoptimized
            sizes="(min-width: 1280px) 20vw, (min-width: 768px) 33vw, 50vw"
            className="object-contain p-3 transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-center text-sm font-semibold text-[var(--sw-brand)]/55">
            <span className="rounded-2xl border border-white/80 bg-white/65 px-5 py-8 shadow-sm">
              SyncroWay
            </span>
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold tracking-[0.12em] text-[var(--sw-brand)] uppercase shadow-sm">
          {product.categoryName || "Marketplace"}
        </span>
        {!isAvailable ? (
          <span className="absolute bottom-3 left-3 rounded-full bg-neutral-900/85 px-3 py-1 text-xs font-semibold text-white">
            Indisponível
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <p className="mb-1 min-h-4 text-xs font-medium text-[var(--sw-muted)]">
          {product.storeName || "Loja parceira"}
        </p>
        <Link
          href={`/product/${product.handle}`}
          className="mb-3 line-clamp-2 min-h-11 text-sm leading-5 font-semibold text-[var(--sw-ink)] hover:text-[var(--sw-brand-bright)]"
        >
          {product.title}
        </Link>
        <div className="mt-auto flex items-end justify-between gap-2">
          <div>
            <p className="mb-0.5 text-[10px] font-medium tracking-wider text-[var(--sw-muted)] uppercase">
              A partir de
            </p>
            <Price
              amount={product.priceRange.minVariantPrice.amount}
              currencyCode={product.priceRange.minVariantPrice.currencyCode}
              className="text-lg font-bold tracking-tight text-[var(--sw-brand)]"
            />
          </div>
          <Link
            href={`/product/${product.handle}`}
            className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full bg-[var(--sw-brand)] text-lg font-semibold text-white transition hover:bg-[var(--sw-brand-bright)]"
            aria-label={`Comprar ${product.title}`}
          >
            →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function ProductGridItems({ products }: { products: Product[] }) {
  return (
    <>
      {products.map((product) => (
        <Grid.Item key={product.handle} className="!aspect-auto">
          <ProductCard product={product} />
        </Grid.Item>
      ))}
    </>
  );
}
