import ProductGridItems from "components/layout/product-grid-items";
import Grid from "components/grid";
import { getCollections, getProducts } from "lib/shopify";
import Link from "next/link";

export default async function HomeContent() {
  const [products, categories] = await Promise.all([
    getProducts({ sortKey: "CREATED_AT", reverse: true }),
    getCollections(),
  ]);
  const visibleCategories = categories\n    .filter((category) => category.handle && category.kind !== "service")\n    .slice(0, 8);
  const featuredProducts = products.slice(0, 8);

  return (
    <div className="pb-16">
      <section className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-[linear-gradient(115deg,#241044_0%,#432078_55%,#7045b2_100%)] px-6 py-12 text-white shadow-[0_24px_60px_rgba(44,18,86,0.20)] sm:px-10 sm:py-16 lg:px-16">
          <div className="pointer-events-none absolute -top-28 -right-20 -z-10 h-80 w-80 rounded-full border-[45px] border-white/10" />
          <div className="pointer-events-none absolute right-[18%] -bottom-36 -z-10 h-72 w-72 rounded-full bg-[#b7ff65]/15 blur-3xl" />
          <div className="max-w-2xl">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-[0.18em] text-[#d8ffae] uppercase">
              <span className="h-2 w-2 rounded-full bg-[#b7ff65]" />
              Seu marketplace local
            </span>
            <h1 className="max-w-xl text-4xl leading-[1.08] font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Tudo o que você procura. Mais perto de você.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-white/75 sm:text-lg">
              Descubra produtos, encontre lojas da sua região e compre com praticidade em um só
              lugar.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/search"
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#b7ff65] px-7 text-sm font-bold text-[#241044] transition hover:bg-[#caff91]"
              >
                Explorar produtos <span className="ml-2 text-lg">→</span>
              </Link>
              <a
                href="#categorias"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/30 px-7 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Ver categorias
              </a>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-xs font-medium text-white/70 sm:mt-12">
            <span>✓ Lojas parceiras</span>
            <span>✓ Compra simples e segura</span>
            <span>✓ Pagamento integrado</span>
          </div>
        </div>
      </section>

      {visibleCategories.length ? (
        <section id="categorias" className="mx-auto max-w-[1440px] px-4 pt-12 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-[0.18em] text-[var(--sw-brand-bright)] uppercase">
                Encontre o que precisa
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--sw-ink)] sm:text-3xl">
                Explore por categoria
              </h2>
            </div>
            <Link
              href="/search"
              className="hidden text-sm font-semibold text-[var(--sw-brand)] hover:underline sm:inline"
            >
              Ver tudo →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {visibleCategories.map((category, index) => (
              <Link
                key={category.handle}
                href={category.path}
                className="group flex min-h-24 flex-col justify-between rounded-2xl border border-[var(--sw-border)] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[var(--sw-brand-bright)] hover:shadow-md"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--sw-surface-soft)] text-lg font-bold text-[var(--sw-brand)]">
                  {["✦", "⌂", "◈", "♡", "▣", "✿", "⚙", "＋"][index % 8]}
                </span>
                <span className="mt-3 line-clamp-2 text-sm font-semibold text-[var(--sw-ink)] group-hover:text-[var(--sw-brand-bright)]">
                  {category.title}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-[1440px] px-4 pt-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-[var(--sw-brand-bright)] uppercase">
              Vitrine SyncroWay
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[var(--sw-ink)] sm:text-3xl">
              Produtos para descobrir
            </h2>
            <p className="mt-2 text-sm text-[var(--sw-muted)]">
              Seleção atualizada diretamente das lojas parceiras.
            </p>
          </div>
          <Link
            href="/search"
            className="text-sm font-semibold whitespace-nowrap text-[var(--sw-brand)] hover:underline"
          >
            Ver catálogo →
          </Link>
        </div>
        {featuredProducts.length ? (
          <Grid className="grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
            <ProductGridItems products={featuredProducts} />
          </Grid>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--sw-border)] bg-white px-6 py-14 text-center">
            <h3 className="text-lg font-semibold text-[var(--sw-ink)]">
              Estamos preparando a vitrine
            </h3>
            <p className="mt-2 text-sm text-[var(--sw-muted)]">
              Os produtos das lojas parceiras aparecerão aqui assim que estiverem disponíveis.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
