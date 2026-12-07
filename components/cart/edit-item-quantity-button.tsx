"use client";

import { MinusIcon, PlusIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { updateItemQuantity } from "components/cart/actions";
import type { CartItem } from "lib/shopify/types";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function EditItemQuantityButton({
  item,
  type,
  optimisticUpdate,
}: {
  item: CartItem;
  type: "plus" | "minus";
  optimisticUpdate: (
    merchandiseId: string,
    updateType: "plus" | "minus" | "delete",
  ) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleUpdate = () => {
    const newQuantity =
      type === "plus" ? item.quantity + 1 : item.quantity - 1;

    startTransition(async () => {
      optimisticUpdate(item.merchandise.id, type);
      await updateItemQuantity(null, {
        merchandiseId: item.merchandise.id,
        quantity: newQuantity,
      });
      router.refresh();
    });
  };

  return (
    <button
      type="button"
      onClick={handleUpdate}
      disabled={isPending}
      aria-label={
        type === "plus" ? "Increase item quantity" : "Reduce item quantity"
      }
      className={clsx(
        "ease flex h-full min-w-[36px] max-w-[36px] flex-none items-center justify-center rounded-full p-2 transition-all duration-200 hover:border-neutral-800 hover:opacity-80",
        {
          "ml-auto": type === "minus",
          "opacity-50": isPending,
        },
      )}
    >
      {type === "plus" ? (
        <PlusIcon className="h-4 w-4 dark:text-neutral-500" />
      ) : (
        <MinusIcon className="h-4 w-4 dark:text-neutral-500" />
      )}
    </button>
  );
}