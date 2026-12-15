import { AddToCart } from "components/cart/add-to-cart";
import Price from "components/price";
import Prose from "components/prose";
import { Product } from "lib/shopify/types";
import { VariantSelector } from "./variant-selector";

export function ProductDescription({ product }: { product: Product }) {
  const minPrice = product.priceRange.minVariantPrice;
  const maxPrice = product.priceRange.maxVariantPrice;
  const hasPriceRange = minPrice.amount !== maxPrice.amount;

  return (
    <>
      <div className="mb-6 border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {product.categoryName ? (
            <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300">
              {product.categoryName}
            </span>
          ) : null}
          <span
            className={
              product.availableForSale
                ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                : "rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-300"
            }
          >
            {product.availableForSale ? "Disponível" : "Esgotado"}
          </span>
        </div>
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-neutral-950 sm:text-4xl dark:text-white">
          {product.title}
        </h1>
        <div className="mt-5">
          <p className="mb-1 text-xs font-medium tracking-wider text-neutral-500 uppercase">
            {hasPriceRange ? "A partir de" : "Preço"}
          </p>
          <div className="text-3xl font-bold tracking-tight text-[var(--sw-brand)]">
            {hasPriceRange ? (
              <Price amount={minPrice.amount} currencyCode={minPrice.currencyCode} />
            ) : (
              <Price amount={maxPrice.amount} currencyCode={maxPrice.currencyCode} />
            )}
          </div>
          {hasPriceRange ? (
            <p className="mt-1 text-xs text-neutral-500">
              O valor final depende da opção selecionada.
            </p>
          ) : null}
        </div>
      </div>
      <div className="mb-6">
        <VariantSelector options={product.options} variants={product.variants} />
      </div>
      {product.descriptionHtml ? (
        <section className="mb-7">
          <h2 className="mb-2 text-sm font-semibold text-neutral-900 dark:text-white">
            Sobre este produto
          </h2>
          <Prose
            className="text-sm leading-7 text-neutral-600 dark:text-neutral-300"
            html={product.descriptionHtml}
          />
        </section>
      ) : null}
      <div className="rounded-2xl bg-neutral-50 p-3 dark:bg-neutral-900">
        <AddToCart product={product} />
        <p className="mt-3 text-center text-xs text-neutral-500">
          Finalize seu pedido com praticidade e segurança.
        </p>
      </div>
    </>
  );
}
