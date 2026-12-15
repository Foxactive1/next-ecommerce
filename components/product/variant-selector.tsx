"use client";

import clsx from "clsx";
import { ProductOption, ProductVariant } from "lib/shopify/types";
import { useRouter, useSearchParams } from "next/navigation";

type Combination = { id: string; availableForSale: boolean; [key: string]: string | boolean };

export function VariantSelector({
  options,
  variants,
}: {
  options: ProductOption[];
  variants: ProductVariant[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasNoOptionsOrJustOneOption =
    !options.length || (options.length === 1 && options[0]?.values.length === 1);
  if (hasNoOptionsOrJustOneOption) return null;

  const combinations: Combination[] = variants.map((variant) => ({
    id: variant.id,
    availableForSale: variant.availableForSale,
    ...variant.selectedOptions.reduce(
      (accumulator, option) => ({ ...accumulator, [option.name.toLowerCase()]: option.value }),
      {},
    ),
  }));

  const updateOption = (name: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set(name, value);
    router.replace(`?${params.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-5">
      {options.map((option) => {
        const optionName = option.name.toLowerCase();
        const selectedValue = searchParams.get(optionName);
        return (
          <fieldset key={option.id}>
            <legend className="mb-3 flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-white">
              {option.name}
              {selectedValue ? (
                <span className="font-normal text-neutral-500">: {selectedValue}</span>
              ) : (
                <span className="font-normal text-neutral-400">— selecione</span>
              )}
            </legend>
            <div className="flex flex-wrap gap-2">
              {option.values.map((value) => {
                const optionParams: Record<string, string> = {};
                searchParams.forEach((v, k) => {
                  optionParams[k] = v;
                });
                optionParams[optionName] = value;
                const filtered = Object.entries(optionParams).filter(([key, current]) =>
                  options.some(
                    (candidate) =>
                      candidate.name.toLowerCase() === key && candidate.values.includes(current),
                  ),
                );
                const available = combinations.some(
                  (combination) =>
                    filtered.every(([key, current]) => combination[key] === current) &&
                    combination.availableForSale,
                );
                const active = selectedValue === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => updateOption(optionName, value)}
                    aria-pressed={active}
                    disabled={!available}
                    title={`${option.name}: ${value}${!available ? " (indisponível)" : ""}`}
                    className={clsx(
                      "min-h-10 rounded-xl border px-4 py-2 text-sm font-medium transition",
                      {
                        "border-[var(--sw-brand)] bg-[var(--sw-brand)] text-white shadow-sm":
                          active,
                        "border-neutral-200 bg-white text-neutral-700 hover:border-[var(--sw-brand)] hover:text-[var(--sw-brand)] dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200":
                          !active && available,
                        "cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400 line-through opacity-60 dark:border-neutral-800 dark:bg-neutral-900":
                          !available,
                      },
                    )}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}
