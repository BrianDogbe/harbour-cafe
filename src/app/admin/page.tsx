import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrderActions } from "@/components/admin/OrderActions";
import { PauseSwitch } from "@/components/admin/PauseSwitch";
import { AutoRefresh } from "@/components/AutoRefresh";
import { formatPesewas } from "@/lib/money";
import { ACTIVE_STATUSES, STATUS_TEXT, type OrderStatus } from "@/lib/order-status";
import { requireStaff, type Staff } from "@/lib/staff";
import { createServerSupabase } from "@/lib/supabase/server";
import { formatCafeTime } from "@/lib/time";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false, follow: false },
};

type StaffOrder = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  note: string | null;
  status: OrderStatus;
  total_pesewas: number;
  created_at: string;
  order_items: { item_name: string; size_label: string; quantity: number }[];
  isNew: boolean;
};

const ORDER_FIELDS =
  "id, order_number, customer_name, customer_phone, note, status, total_pesewas, created_at, order_items ( item_name, size_label, quantity )";

const NEW_FOR_MINUTES = 3;

const COLUMNS: { status: OrderStatus; title: string; empty: string }[] = [
  { status: "received", title: "New orders", empty: "No new orders." },
  { status: "preparing", title: "Preparing", empty: "Nothing being prepared." },
  { status: "ready", title: "Ready to collect", empty: "Nothing waiting at the counter." },
];

// Loads everything the board needs. Kept out of the component so the "new order" check,
// which reads the current time, happens once per visit after the staff check.
async function loadBoard(): Promise<{ staff: Staff; active: StaffOrder[]; finished: StaffOrder[]; accepting: boolean | null }> {
  const staff = await requireStaff();
  const supabase = await createServerSupabase();

  const [active, finished, settings] = await Promise.all([
    supabase.from("orders").select(ORDER_FIELDS).in("status", ACTIVE_STATUSES).order("created_at", { ascending: true }),
    supabase
      .from("orders")
      .select(ORDER_FIELDS)
      .in("status", ["collected", "cancelled"])
      .order("updated_at", { ascending: false })
      .limit(10),
    supabase.from("cafe_settings").select("accepting_orders").single(),
  ]);

  if (active.error) throw new Error(`Could not load orders: ${active.error.message}`);
  if (finished.error) throw new Error(`Could not load orders: ${finished.error.message}`);

  const newSince = Date.now() - NEW_FOR_MINUTES * 60_000;
  const withNew = (rows: unknown) =>
    ((rows ?? []) as Omit<StaffOrder, "isNew">[]).map((order) => ({
      ...order,
      isNew: order.status === "received" && new Date(order.created_at).getTime() > newSince,
    }));

  return {
    staff,
    active: withNew(active.data),
    finished: withNew(finished.data),
    accepting: settings.data ? (settings.data.accepting_orders as boolean) : null,
  };
}

async function Board() {
  const { staff, active, finished, accepting } = await loadBoard();

  return (
    <>
      <AutoRefresh seconds={15} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted">
          {active.length === 0 ? "All caught up." : `${active.length} to do.`} Updates by itself every 15 seconds.
        </p>
        {staff.role === "manager" && accepting !== null && (
          <div className="rounded-2xl border border-line bg-white px-4 py-2">
            <PauseSwitch accepting={accepting} />
          </div>
        )}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-3">
        {COLUMNS.map((column) => {
          const orders = active.filter((order) => order.status === column.status);
          return (
            <section
              key={column.status}
              aria-labelledby={`col-${column.status}`}
              className="rounded-2xl border border-line bg-mist/60 p-3"
            >
              <h2 id={`col-${column.status}`} className="flex items-center justify-between px-2 py-1 text-lg font-extrabold text-harbour">
                {column.title}
                <span className="grid min-w-7 place-items-center rounded-full bg-white px-2 text-sm tabular-nums">{orders.length}</span>
              </h2>
              {orders.length === 0 ? (
                <p className="px-2 py-6 text-center text-sm text-muted">{column.empty}</p>
              ) : (
                <ul className="mt-2 space-y-3">
                  {orders.map((order) => (
                    <OrderCard key={order.id} order={order} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      <section aria-labelledby="finished-title">
        <h2 id="finished-title" className="text-xl font-extrabold text-harbour">
          Recently finished
        </h2>
        {finished.length === 0 ? (
          <p className="mt-2 text-muted">Nothing finished yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white">
            {finished.map((order) => (
              <li key={order.id} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3">
                <span>
                  <span className="font-bold">{order.order_number}</span> {order.customer_name}
                </span>
                <span className="text-muted">
                  {STATUS_TEXT[order.status].label}, {formatPesewas(order.total_pesewas)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function OrderCard({ order }: { order: StaffOrder }) {
  return (
    <li className={`rounded-xl border bg-white p-4 ${order.isNew ? "border-signal shadow-[0_0_0_3px_rgba(244,180,26,0.35)]" : "border-line"}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-2xl font-extrabold">{order.order_number}</h3>
        {order.isNew && <span className="rounded-full bg-signal px-2.5 py-0.5 text-sm font-bold text-harbour-deep">New</span>}
      </div>
      <p className="mt-1 text-sm text-muted">
        {order.customer_name},{" "}
        <a href={`tel:${order.customer_phone}`} className="font-bold text-sea underline underline-offset-4">
          {order.customer_phone}
        </a>
        <br />
        Placed {formatCafeTime(order.created_at)}
      </p>
      <ul className="mt-3 space-y-1">
        {order.order_items.map((line) => (
          <li key={`${line.item_name}-${line.size_label}`}>
            <span className="font-bold">{line.quantity} ×</span> {line.item_name} ({line.size_label})
          </li>
        ))}
      </ul>
      {order.note && <p className="mt-3 rounded-lg border-l-4 border-signal bg-mist p-3 text-sm">Note: {order.note}</p>}
      <p className="mt-3 font-bold">To collect: {formatPesewas(order.total_pesewas)}</p>
      <div className="mt-4">
        <OrderActions orderId={order.id} orderNumber={order.order_number} status={order.status} />
      </div>
    </li>
  );
}

function BoardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading orders" className="grid gap-5 lg:grid-cols-3">
      {[0, 1, 2].map((n) => (
        <div key={n} className="h-64 animate-pulse rounded-2xl bg-line/60" />
      ))}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <AdminShell>
      <h1 className="text-4xl font-extrabold tracking-tight text-harbour">Orders</h1>
      <Suspense fallback={<BoardSkeleton />}>
        <Board />
      </Suspense>
    </AdminShell>
  );
}
