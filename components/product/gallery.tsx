"use client";

import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";

export function Gallery({ images }: { images: { src: string; altText: string }[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedIndex = Number.parseInt(searchParams.get("image") || "0", 10);
  const imageIndex =
    Number.isFinite(requestedIndex) && requestedIndex >= 0 && requestedIndex < images.length
      ? requestedIndex
      : 0;

  const updateImage = (index: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("image", String(index));
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  if (!images.length) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-2xl bg-neutral-100 text-sm text-neutral-500 dark:bg-neutral-900">
        Imagem não disponível
      </div>
    );
  }

  const activeImage = images[imageIndex] || images[0]!;
  const nextImageIndex = (imageIndex + 1) % images.length;
  const previousImageIndex = (imageIndex - 1 + images.length) % images.length;

  return (
    <div className="space-y-4">
      <div className="group relative aspect-square w-full overflow-hidden rounded-2xl bg-neutral-50 dark:bg-neutral-900">
        <Image
          className="object-contain p-5 transition-transform duration-500 group-hover:scale-[1.03] sm:p-8"
          fill
          sizes="(min-width: 1024px) 48vw, 100vw"
          alt={activeImage.altText || "Imagem do produto"}
          src={activeImage.src}
          priority
        />
        {images.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => updateImage(previousImageIndex)}
              aria-label="Imagem anterior"
              className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-neutral-200 bg-white/90 text-neutral-800 shadow-sm transition hover:scale-105 hover:bg-white dark:border-neutral-700 dark:bg-neutral-950/90 dark:text-white"
            >
              <ArrowLeftIcon className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => updateImage(nextImageIndex)}
              aria-label="Próxima imagem"
              className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-neutral-200 bg-white/90 text-neutral-800 shadow-sm transition hover:scale-105 hover:bg-white dark:border-neutral-700 dark:bg-neutral-950/90 dark:text-white"
            >
              <ArrowRightIcon className="h-5 w-5" />
            </button>
            <span className="absolute right-3 bottom-3 rounded-full bg-neutral-950/70 px-3 py-1 text-xs font-medium text-white">
              {imageIndex + 1} / {images.length}
            </span>
          </>
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={image.src}
              type="button"
              onClick={() => updateImage(index)}
              aria-label={`Ver imagem ${index + 1}`}
              aria-pressed={index === imageIndex}
              className={`relative h-20 w-20 flex-none overflow-hidden rounded-xl border-2 bg-neutral-50 transition sm:h-24 sm:w-24 dark:bg-neutral-900 ${index === imageIndex ? "border-[var(--sw-brand)] ring-2 ring-[var(--sw-brand)]/20" : "border-transparent opacity-75 hover:opacity-100"}`}
            >
              <Image
                src={image.src}
                alt={image.altText || `Miniatura ${index + 1}`}
                fill
                sizes="96px"
                className="object-contain p-2"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
