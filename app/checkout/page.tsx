"use client";

import { removeItem } from "components/cart/actions";
import { useCart } from "components/cart/cart-context";
import Price from "components/price";
import { getAccessToken } from "lib/syncroway/auth";
import { syncCartToBackend, type BackendCart } from "lib/syncroway/cart";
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
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "card_online">("pix");
  const [couponCode, setCouponCode] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [charge, setCharge] = useState<ActiveCharge | null>(null);
  const [backendCart, setBackendCart] = useState<BackendCart | null>(null);

  useEffect(() => {
    setToken(getAccessToken());
  }, []);

  useEffect(() => {
    if (!charge || charge.payment.order_payment_status === "paid") return;
    const interval = setInterval(async () => {
      try {
        const updated = await getOrderPayment(charge.orderId);
        setCharge((current) => (current ? { ...current, payment: updated } : current));
        if (updated.order_payment_status === "paid") clearInterval(interval);
      } catch {
        if (!getAccessToken()) clearInterval(interval);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [charge]);

  const lines = cart?.lines ?? [];

  // Mantém o resumo de frete alinhado ao carrinho persistido na API.
  useEffect(() => {
    const activeToken = token || getAccessToken();
    if (!activeToken || !lines.length || charge) return;

    let cancelled = false;
    syncCartToBackend(lines, activeToken)
      .then((quote) => {
        if (!cancelled) setBackendCart(quote);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Não foi possível calcular o frete.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, cart, charge]);

  const clearLocalCart = async () => {
    startTransition(() => {
      for (const line of lines) updateCartItem(line.merchandise.id, "delete");
    });
    for (const line of lines) await removeItem(null, line.merchandise.id);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!lines.length || submitting) return;
    setError(null);

    const activeToken = getAccessToken() || token.trim();
    if (!activeToken) {
      setError("Faça login na sua conta antes de finalizar o pagamento.");
      return;
    }

    setSubmitting(true);
    try {
      // O carrinho do banco é a única fonte usada pelo checkout da API.
      const synchronizedCart = await syncCartToBackend(lines, activeToken);
      setBackendCart(synchronizedCart);

      const checkout = await submitCheckout(
        {
          address,
          payment_method: paymentMethod,
          notes: notes.trim() || undefined,
          coupon_code: couponCode.trim() || undefined,
        },
        activeToken,
      );

      const orders = checkout.orders || [];
      if (orders.length !== 1) {
        throw new Error(
          "A API retornou mais de um pedido. O fluxo individual de cobrança não será usado para evitar pagamentos parciais.",
        );
      }

      const order = orders[0];
      if (!order?.id) throw new Error("A API criou o pedido sem um identificador válido.");

      // A API mantém a cobrança individual por pedido e evita duplicidade.
      const payment = await createOrderPayment(order.id, activeToken, cpfCnpj);
      let pix: OrderPixResponse | null = null;
      if (payment.billing_type === "PIX") {
        try {
          pix = await getOrderPix(order.id, activeToken);
        } catch {
          // A cobrança já existe. Não repetir POST; permitir consultar a fatura.
          pix = null;
        }
      }

      await clearLocalCart();
      setCharge({
        orderId: order.id,
        orderCode: order.code || String(order.id),
        payment,
        pix,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erro ao processar o checkout.");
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
            {isPaid ? "PAGO" : charge.payment.order_payment_status || charge.payment.state}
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
                    window.setTimeout(() => setCopied(false), 2500);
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
        {!isPaid && !charge.pix?.encodedImage && !charge.payment.invoice_url ? (
          <p className="mt-5 text-sm text-amber-600">
            A cobrança foi registrada. Consulte seu pedido ou fale com o suporte para recuperar os
            dados de pagamento. Não gere outra cobrança.
          </p>
        ) : null}
        <Link href="/" className="mt-6 inline-block text-sm text-blue-500 hover:underline">
          Voltar para a loja
        </Link>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <h1 className="text-2xl font-bold">Seu carrinho está vazio</h1>
        <Link href="/" className="mt-6 inline-block rounded-full bg-blue-600 px-6 py-3 text-white">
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
          <div
            role="alert"
            className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-400"
          >
            {error}
          </div>
        ) : null}
        {!token ? (
          <div className="space-y-2 rounded-md border border-neutral-200 p-3 dark:border-neutral-800">
            <div className="flex items-center justify-between gap-2">
              <label className="text-sm font-medium">Autenticação necessária</label>
              <Link
                href="/login?next=/checkout"
                className="text-sm font-medium text-blue-500 hover:underline"
              >
                Ir para login
              </Link>
            </div>
          </div>
        ) : null}
        <div>
          <label className="mb-1 block text-sm font-medium">
            CPF ou CNPJ (obrigatório na primeira cobrança)
          </label>
          <input
            required
            inputMode="numeric"
            autoComplete="off"
            value={cpfCnpj}
            onChange={(e) => setCpfCnpj(e.target.value)}
            placeholder="000.000.000-00"
            className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Endereço de entrega</label>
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
              Forma de pagamento (disponível nesta integração)
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as "pix" | "card_online")}
              className="w-full rounded-md border border-neutral-300 bg-neutral-900 px-3 py-2 text-sm text-white dark:border-neutral-700"
            >
              <option value="pix">Pix</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Cupom (opcional)</label>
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
          <label className="mb-1 block text-sm font-medium">Observações (opcional)</label>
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
          disabled={submitting || !token}
          className="w-full rounded-full bg-blue-600 py-3 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60"
        >
          {submitting ? "Sincronizando e processando..." : "Gerar cobrança"}
        </button>
      </form>
      <div className="space-y-4 rounded-lg border border-neutral-200 p-6 lg:col-span-5">
        <h2 className="text-lg font-semibold">Resumo ({cart?.totalQuantity} itens)</h2>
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
        {backendCart?.stores?.length ? (
          <div className="space-y-2 border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <p className="text-sm font-semibold">Entrega por estabelecimento</p>
            {backendCart.stores.map((store) => (
              <div key={store.store_id} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-neutral-600 dark:text-neutral-300">{store.store_name}</span>
                <Price amount={String(store.delivery_fee)} currencyCode="BRL" />
              </div>
            ))}
          </div>
        ) : (
          <p className="border-t border-neutral-200 pt-4 text-xs text-neutral-500 dark:border-neutral-800">
            {token ? "Calculando o frete configurado para a loja..." : "Entre na sua conta para consultar o frete da loja."}
          </p>
        )}
        <div className="flex items-center justify-between text-sm">
          <span>Subtotal calculado pela API</span>
          <Price
            amount={String(backendCart?.subtotal ?? cart?.cost.totalAmount.amount ?? "0.00")}
            currencyCode="BRL"
          />
        </div>
        <div className="flex items-center justify-between border-t border-neutral-200 pt-4 text-base font-semibold dark:border-neutral-800">
          <span>Total estimado com entrega</span>
          <Price
            amount={String(backendCart?.total ?? cart?.cost.totalAmount.amount ?? "0.00")}
            currencyCode="BRL"
          />
        </div>
        <p className="text-xs text-neutral-500">
          O frete exibido vem da configuração da loja na API SyncroWay. O valor definitivo, estoque e descontos são confirmados pelo servidor ao finalizar o pedido.
        </p>
      </div>
    </div>
  );
}
