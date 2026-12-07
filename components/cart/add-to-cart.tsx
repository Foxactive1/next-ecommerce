"use client";

import { PlusIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { addItem } from "components/cart/actions";
import { Product, ProductVariant } from "lib/shopify/types";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useTransition } from "react";
import { useCart } from "./cart-context";

export function AddToCart({ product }: { product: Product }) {
  const { variants, availableForSale } = product;
  const isService = product.tags?.includes("service") ?? false;
  const { addCartItem } = useCart();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const variant = variants.find((v: ProductVariant) =>
    v.selectedOptions.every(
      (option) => option.value === searchParams.get(option.name.toLowerCase()),
    ),
  );
  const defaultVariantId = variants.length >= 1 ? variants[0]?.id : undefined;
  const selectedVariantId = variant?.id || defaultVariantId;
  const finalVariant = variants.find((v) => v.id === selectedVariantId);

  const buttonClasses =
    "relative flex w-full items-center justify-center rounded-full bg-blue-600 p-4 tracking-wide text-white";

  if (isService) {
    return (
      <Link href={`/services/${product.handle}`} className={clsx(buttonClasses, "text-center")}>
        Consultar serviço e agendar
      </Link>
    );
  }

  const disabledClasses = "cursor-not-allowed opacity-60 hover:opacity-60";

  if (!availableForSale) {
    return (
      <button
        type="button"
        disabled
        className={clsx(buttonClasses, disabledClasses)}
      >
        Out Of Stock
      </button>
    );
  }

  if (!selectedVariantId || !finalVariant) {
    return (
      <button
        type="button"
        aria-label="Please select an option"
        disabled
        className={clsx(buttonClasses, disabledClasses)}
      >
        <div className="absolute left-0 ml-4">
          <PlusIcon className="h-5" />
        </div>
        Add To Cart
      </button>
    );
  }

  const handleAdd = () => {
    startTransition(async () => {
      addCartItem(finalVariant, product);
      await addItem(null, selectedVariantId);
      router.refresh();
    });
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleAdd}
        disabled={isPending}
        aria-label="Add to cart"
        className={clsx(buttonClasses, {
          "hover:opacity-90": !isPending,
          "opacity-75": isPending,
        })}
      >
        <div className="absolute left-0 ml-4">
          <PlusIcon className="h-5" />
        </div>
        {isPending ? "Adicionando..." : "Add To Cart"}
      </button>
    </div>
  );
}