import Prose from "components/prose";
import { getPage } from "lib/shopify";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export async function generateMetadata(props: {
  params: Promise<{ page: string }>;
}): Promise<Metadata> {
  const { page: handle } = await props.params;
  const page = await getPage(handle);

  if (!page) return notFound();

  return {
    title: page.seo?.title || page.title,
    description: page.seo?.description || page.bodySummary,
    openGraph: {
      publishedTime: page.createdAt,
      modifiedTime: page.updatedAt,
      type: "article",
    },
  };
}

async function PageContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ page: string }>;
}) {
  const { page: handle } = await paramsPromise;
  const page = await getPage(handle);

  if (!page) {
    return notFound();
  }

  return (
    <div className="mx-auto max-w-screen-md px-4 py-12">
      <h1 className="mb-8 text-4xl font-bold">{page.title}</h1>
      <Prose className="mb-8" html={page.body} />
      <p className="text-sm italic text-neutral-500">
        {`Atualizado em ${new Date(page.updatedAt).toLocaleDateString("pt-BR")}.`}
      </p>
    </div>
  );
}

export default function Page(props: {
  params: Promise<{ page: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-screen-md px-4 py-12">
          <div className="mb-6 h-10 w-64 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-40 w-full animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        </div>
      }
    >
      <PageContent paramsPromise={props.params} />
    </Suspense>
  );
}