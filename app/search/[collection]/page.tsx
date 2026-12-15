import Grid from "components/grid";
import ProductGridItems from "components/layout/product-grid-items";
import { defaultSort, sorting } from "lib/constants";
import { getCollectionProducts } from "lib/shopify";
import { Suspense } from "react";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;
type RouteParams = Promise<{ collection: string }>;

async function CategoryResults({
  paramsPromise,
  searchParamsPromise,
}: {
  paramsPromise: RouteParams;
  searchParamsPromise?: SearchParams;
}) {
  const [params, resolvedSearchParams] = await Promise.all([
    paramsPromise,
    searchParamsPromise ?? Promise.resolve({} as { [key: string]: string | string[] | undefined }),
  ]);

  const sort =
    typeof resolvedSearchParams.sort === "string" ? resolvedSearchParams.sort : undefined;
  const query = typeof resolvedSearchParams.q === "string" ? resolvedSearchParams.q.trim() : "";

  const { sortKey, reverse } = sorting.find((item) => item.slug === sort) || defaultSort;

  const products = await getCollectionProducts({
    collection: params.collection,
    sortKey,
    reverse,
    query,
  });

  return (
    <>
      {products.length === 0 ? (
        <p className="py-3 text-lg">
          {query
            ? `Nenhum produto encontrado para “${query}” nesta categoria.`
            : "Nenhum produto disponível nesta categoria."}
        </p>
      ) : (
        <Grid className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          <ProductGridItems products={products} />
        </Grid>
      )}
    </>
  );
}

export default function CategoryPage(props: { params: RouteParams; searchParams?: SearchParams }) {
  return (
    <Suspense
      fallback={
        <Grid className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-square w-full animate-pulse rounded bg-neutral-200 dark:bg-neutral-800"
            />
          ))}
        </Grid>
      }
    >
      <CategoryResults paramsPromise={props.params} searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}
