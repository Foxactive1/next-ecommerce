"use client";

import { removeItem } from "components/cart/actions";
import { useCart } from "components/cart/cart-context";
import Price from "components/price";
import { getAccessToken } from "lib/syncroway/auth";
import {
  createOrderPayment,
  getOrderPayment,
  getOrderPix,
  OrderPaymentResponse,
  OrderPixResponse,
  submitCheckout,
} from "lib/syncroway/payments";
import Link from "next/link";
import { FormEvent, startTransition, useEffect, useState } from "react";

interface ActiveCharge {
  orderId: number;
  orderCode: string;
  payment: OrderPaymentResponse;
  pix: OrderPixResponse | null;
}

export default function CheckoutPage() {
  const { cart, updateCartItem } = useCart();
  const [token, setToken] = useState("");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "card_online">(
    "pix"
  );
  const [couponCode, setCouponCode] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [charge, setCharge] = useState<ActiveCharge | null>(null);

  useEffect(() => {
    setToken(getAccessToken());
  }, []);

  useEffect(() => {
    if (!charge) return;
    if (charge.payment.order_payment_status === "paid") return;

    const interval = setInterval(async () => {
      try {
        const updated = await getOrderPayment(charge.orderId, undefined);
        setToken(getAccessToken());
        setCharge((prev) =>
          prev ? { ...prev, payment: updated } : prev
        );
        if (updated.order_payment_status === "paid") {
          clearInterval(interval);
        }
      } catch (err: unknown) {
        const currentToken = getAccessToken();
        setToken(currentToken);
        if (
          !currentToken ||
          (err instanceof Error &&
            err.message.toLowerCase().includes("sessão expirada"))
        ) {
          clearInterval(interval);
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [charge]);

  const lines = cart?.lines ?? [];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lines.length || submitting) return;
    setError(null);

    const activeToken = getAccessToken() || token.trim();
    if (!activeToken) {
      setError("Faça login na sua conta antes de finalizar o pagamento.");
      return;
    }

    setSubmitting(true);
    try {
      const checkoutRes = await submitCheckout(
        {
          address,
          payment_method: paymentMethod,
          notes: notes.trim() || undefined,
          coupon_code: couponCode.trim() || undefined,
        },
        undefined
      );

      const firstOrder = checkoutRes.orders?.[0];
      const orderId = firstOrder?.id ?? checkoutRes.id;
      const orderCode = firstOrder?.code ?? checkoutRes.code ?? String(orderId);

      if (!orderId) {
        throw new Error("Pedido criado sem identificador válido.");
      }

      const paymentRes = await createOrderPayment(
        orderId,
        undefined,
        cpfCnpj
      );

      let pixData: OrderPixResponse | null = null;
      if (paymentRes.billing_type === "PIX") {
        pixData = await getOrderPix(orderId, undefined);
      }

      setToken(getAccessToken());

      startTransition(() => {
        for (const line of lines) {
          updateCartItem(line.merchandise.id, "delete");
          removeItem(null, line.merchandise.id);
        }
      });

      setCharge({
        orderId,
        orderCode,
        payment: paymentRes,
        pix: pixData,
      });
    } catch (err: unknown) {
      setToken(getAccessToken());
      setError(
        err instanceof Error ? err.message : "Erro ao processar o checkout."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (charge) {
    const isPaid = charge.payment.order_payment_status === "paid";

    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <h1 className="text-3xl font-bold">
          {isPaid ? "Pagamento confirmado!" : "Aguardando pagamento"}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Pedido <strong>{charge.orderCode}</strong> · Valor:{" "}
          <strong>R$ {String(charge.payment.amount)}</strong> · Status:{" "}
          <strong>
            {isPaid
              ? "PAGO"
              : charge.payment.order_payment_status || charge.payment.state}
          </strong>
        </p>

        {!isPaid && charge.pix?.encodedImage ? (
          <div className="mt-6 rounded-xl border border-neutral-200 p-6 dark:border-neutral-800">
            <p className="mb-4 text-sm font-medium">
              Escaneie o QR Code Pix ou copie o código abaixo:
            </p>
            <img
              src={`data:image/png;base64,${charge.pix.encodedImage}`}
              alt="QR Code Pix SyncroWay"
              className="mx-auto h-56 w-56 rounded-lg bg-white p-2"
            />
            {charge.pix.payload ? (
              <>
                <textarea
                  readOnly
                  rows={3}
                  value={charge.pix.payload}
                  className="mt-4 w-full rounded-md border border-neutral-300 bg-transparent p-2 text-xs dark:border-neutral-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(charge.pix!.payload!);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2500);
                  }}
                  className="mt-3 w-full rounded-full bg-blue-600 py-2.5 text-sm font-medium text-white hover:opacity-90"
                >
                  {copied ? "Código Pix copiado!" : "Copiar código Pix"}
                </button>
              </>
            ) : null}
          </div>
        ) : null}

        {!isPaid && charge.payment.invoice_url ? (
          <div className="mt-6">
            <a
              href={charge.payment.invoice_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-full bg-blue-600 px-6 py-3 text-sm font-medium text-white hover:opacity-90"
            >
              Abrir fatura Asaas
            </a>
          </div>
        ) : null}

        <Link
          href="/"
          className="mt-6 inline-block text-sm text-blue-500 hover:underline"
        >
          Voltar para a loja
        </Link>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-2xl font-bold">Seu carrinho está vazio</h1>
        <Link
          href="/"
          className="mt-6 inline-block rounded-full bg-blue-600 px-6 py-3 text-sm font-medium text-white"
        >
          Ver produtos
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 px-4 py-10 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-neutral-200 p-6 lg:col-span-7 dark:border-neutral-800"
      >
        <h1 className="text-2xl font-bold">Finalizar pedido</h1>

        {error ? (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </div>
        ) : null}

        {!token ? (
          <div className="space-y-2 rounded-md border border-neutral-200 p-3 dark:border-neutral-800">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-medium">
                Autenticação necessária
              </label>
              <Link
                href="/login?next=/checkout"
                className="text-sm font-medium text-blue-500 hover:underline"
              >
                Ir para login
              </Link>
            </div>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Ou cole o access_token (Bearer) manualmente"
              className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
            />
          </div>
        ) : null}

        <div>
          <label className="mb-1 block text-sm font-medium">
            CPF ou CNPJ (obrigatório na 1ª cobrança)
          </label>
          <input
            type="text"
            value={cpfCnpj}
            onChange={(e) => setCpfCnpj(e.target.value)}
            placeholder="000.000.000-00"
            className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Endereço de entrega
          </label>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Rua, número, bairro, cidade"
            className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Forma de pagamento
            </label>
            <select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as "pix" | "card_online")
              }
              className="w-full rounded-md border border-neutral-300 bg-neutral-900 px-3 py-2 text-sm text-white dark:border-neutral-700"
            >
              <option value="pix">Pix</option>
              <option value="card_online">Cartão online (Asaas)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Cupom (opcional)
            </label>
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="EX: BEMVINDO10"
              className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm uppercase dark:border-neutral-700"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Observações (opcional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Complemento ou observação para a entrega"
            className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-blue-600 py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? "Processando..." : "Gerar cobrança"}
        </button>
      </form>

      <div className="space-y-4 rounded-lg border border-neutral-200 p-6 lg:col-span-5 dark:border-neutral-800">
        <h2 className="text-lg font-semibold">
          Resumo ({cart?.totalQuantity} itens)
        </h2>
        <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {lines.map((line) => (
            <li
              key={line.id || line.merchandise.id}
              className="flex items-center justify-between py-3 text-sm"
            >
              <span>
                {line.quantity}× {line.merchandise.product.title}
              </span>
              <Price
                amount={line.cost.totalAmount.amount}
                currencyCode={line.cost.totalAmount.currencyCode}
              />
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-neutral-200 pt-4 text-base font-semibold dark:border-neutral-800">
          <span>Total</span>
          <Price
            amount={cart?.cost.totalAmount.amount || "0.00"}
            currencyCode={cart?.cost.totalAmount.currencyCode || "BRL"}
          />
        </div>
      </div>
    </div>
  );
}