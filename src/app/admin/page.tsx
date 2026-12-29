import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { OrderActions } from "@/components/admin/OrderActions";
import { PauseSwitch } from "@/components/admin/PauseSwitch";
import { formatPesewas } from "@/lib/money";
import { ACTIVE_STATUSES, STATUS_TEXT, type OrderStatus } from "@/lib/order-status";
import { requireStaff } from "@/lib/staff";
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
};

const ORDER_FIELDS =
  "id, order_number, customer_name, customer_phone, note, status, total_pesewas, created_at, order_items ( item_name, size_label, quantity )";

async function Orders() {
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

  const activeOrders = (active.data ?? []) as unknown as StaffOrder[];
  const finishedOrders = (finished.data ?? []) as unknown as StaffOrder[];

  return (
    <>
      {staff.role === "manager" && settings.data && (
        <section aria-label="Taking orders" className="rounded-2xl border border-line bg-white p-5">
          <PauseSwitch accepting={settings.data.accepting_orders as boolean} />
        </section>
      )}

      <section aria-labelledby="active-title">
        <h2 id="active-title" className="text-2xl font-extrabold text-harbour">
          To do <span className="text-muted">({activeOrders.length})</span>
        </h2>
        <p className="text-muted">Oldest first. Reload to check for new orders.</p>
        {activeOrders.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-line bg-white p-6 text-muted">No orders waiting. All caught up.</p>
        ) : (
          <ul className="mt-4 space-y-4">
            {activeOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="finished-title">
        <h2 id="finished-title" className="text-xl font-extrabold text-harbour">
          Recently finished
        </h2>
        {finishedOrders.length === 0 ? (
          <p className="mt-2 text-muted">Nothing finished yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white">
            {finishedOrders.map((order) => (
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
    <li className="rounded-2xl border border-line bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-2xl font-extrabold">{order.order_number}</h3>
        <span className="rounded-full bg-mist px-3 py-1 text-sm font-bold text-harbour">
          {STATUS_TEXT[order.status].label}
        </span>
      </div>
      <p className="mt-1 text-muted">
        {order.customer_name},{" "}
        <a href={`tel:${order.customer_phone}`} className="font-bold text-sea underline underline-offset-4">
          {order.customer_phone}
        </a>
        , placed {formatCafeTime(order.created_at)}
      </p>
      <ul className="mt-3 space-y-1">
        {order.order_items.map((line) => (
          <li key={`${line.item_name}-${line.size_label}`}>
            <span className="font-bold">{line.quantity} ×</span> {line.item_name} ({line.size_label})
          </li>
        ))}
      </ul>
      {order.note && <p className="mt-3 rounded-lg border-l-4 border-signal bg-mist p-3">Note: {order.note}</p>}
      <p className="mt-3 font-bold">To collect: {formatPesewas(order.total_pesewas)}</p>
      <div className="mt-4">
        <OrderActions orderId={order.id} orderNumber={order.order_number} status={order.status} />
      </div>
    </li>
  );
}

export default function OrdersPage() {
  return (
    <AdminShell>
      <h1 className="text-4xl font-extrabold tracking-tight text-harbour">Orders</h1>
      <Suspense fallback={<p className="text-muted" aria-busy="true">Loading orders…</p>}>
        <Orders />
      </Suspense>
    </AdminShell>
  );
}
