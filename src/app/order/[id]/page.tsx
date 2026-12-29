import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/AutoRefresh";
import { ClearBag } from "@/components/bag/ClearBag";
import { OrderTracker } from "@/components/OrderTracker";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { formatPesewas } from "@/lib/money";
import { STATUS_TEXT, type OrderStatus } from "@/lib/order-status";
import { createSecretClient } from "@/lib/supabase/secret";
import { formatCafeTime } from "@/lib/time";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/order/[id]">;

type OrderRow = {
  order_number: string;
  customer_name: string;
  customer_phone: string;
  note: string | null;
  status: OrderStatus;
  total_pesewas: number;
  created_at: string;
  order_items: {
    item_name: string;
    size_label: string;
    unit_price_pesewas: number;
    quantity: number;
    line_total_pesewas: number;
  }[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The receipt. Its address is the order's long random id, which can't be guessed,
// so nobody can open someone else's order by trying HC-1001, HC-1002 and so on.
async function Receipt({ params, searchParams }: Props) {
  const { id } = await params;
  const { new: justPlaced } = await searchParams;
  if (!UUID.test(id)) notFound();

  const supabase = createSecretClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "order_number, customer_name, customer_phone, note, status, total_pesewas, created_at, order_items ( item_name, size_label, unit_price_pesewas, quantity, line_total_pesewas )",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load the order: ${error.message}`);
  if (!data) notFound();

  const order = data as unknown as OrderRow;
  const status = STATUS_TEXT[order.status];
  const finished = order.status === "collected" || order.status === "cancelled";

  return (
    <>
      {justPlaced === "1" && <ClearBag />}
      {!finished && <AutoRefresh seconds={20} />}

      <section aria-labelledby="order-title" className="rounded-2xl bg-harbour p-6 text-white sm:p-8">
        <p className="text-white/80">{justPlaced === "1" ? "Thank you. Your order is in." : "Your order"}</p>
        <h1 id="order-title" className="mt-1 font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
          {order.order_number}
        </h1>
        <div className="mt-6">
          <OrderTracker status={order.status} />
        </div>
        <p className="mt-5 text-lg font-bold" role="status">
          {status.customer}
        </p>
        {!finished && (
          <p className="mt-1 text-sm text-white/70">
            Show this number at the counter and pay when you collect. This page updates by itself.
          </p>
        )}
      </section>

      <section aria-labelledby="items-title" className="rounded-2xl border border-line bg-white p-6">
        <h2 id="items-title" className="text-xl font-extrabold text-harbour">
          What you ordered
        </h2>
        <ul className="mt-3 divide-y divide-line">
          {order.order_items.map((line) => (
            <li key={`${line.item_name}-${line.size_label}`} className="flex items-baseline justify-between gap-4 py-3">
              <span>
                <span className="font-bold">
                  {line.quantity} × {line.item_name}
                </span>
                <span className="block text-sm text-muted">
                  {line.size_label}, {formatPesewas(line.unit_price_pesewas)} each
                </span>
              </span>
              <span className="font-bold tabular-nums">{formatPesewas(line.line_total_pesewas)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex items-baseline justify-between border-t-2 border-harbour pt-3 text-lg font-extrabold">
          <span>Total to pay</span>
          <span className="tabular-nums">{formatPesewas(order.total_pesewas)}</span>
        </p>
      </section>

      <section aria-labelledby="details-title" className="rounded-2xl border border-line bg-white p-6">
        <h2 id="details-title" className="text-xl font-extrabold text-harbour">
          Order details
        </h2>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="text-muted">Name</dt>
          <dd>{order.customer_name}</dd>
          <dt className="text-muted">Phone</dt>
          <dd>Ending {order.customer_phone.slice(-4)}</dd>
          <dt className="text-muted">Placed</dt>
          <dd>{formatCafeTime(order.created_at)}</dd>
          {order.note && (
            <>
              <dt className="text-muted">Note</dt>
              <dd>{order.note}</dd>
            </>
          )}
        </dl>
      </section>

      <Link
        href="/"
        className="inline-flex min-h-11 items-center rounded-full border-2 border-harbour px-6 font-bold text-harbour hover:bg-harbour hover:text-white"
      >
        Back to the menu
      </Link>
    </>
  );
}

export default function OrderPage(props: Props) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-5 py-10">
        <Suspense
          fallback={
            <p className="text-muted" aria-busy="true">
              Loading your order…
            </p>
          }
        >
          <Receipt {...props} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
