import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { StockRow } from "@/components/admin/StockRow";
import { requireStaff } from "@/lib/staff";
import { createServerSupabase } from "@/lib/supabase/server";
import { formatCafeTime } from "@/lib/time";

export const metadata: Metadata = {
  title: "Stock",
  robots: { index: false, follow: false },
};

type SizeRow = {
  id: string;
  label: string;
  track_stock: boolean;
  stock: number;
  is_active: boolean;
  sort_order: number;
  menu_items: { name: string; sort_order: number; categories: { name: string; sort_order: number } };
};

type ChangeRow = {
  id: number;
  change: number;
  reason: string;
  created_at: string;
  item_sizes: { label: string; menu_items: { name: string } };
};

const REASONS: Record<string, string> = {
  order: "Ordered",
  restock: "Restock",
  correction: "Correction",
  order_cancelled: "Order cancelled",
};

async function Stock() {
  await requireStaff();
  const supabase = await createServerSupabase();

  const [sizes, changes] = await Promise.all([
    supabase
      .from("item_sizes")
      .select("id, label, track_stock, stock, is_active, sort_order, menu_items ( name, sort_order, categories ( name, sort_order ) )"),
    supabase
      .from("stock_changes")
      .select("id, change, reason, created_at, item_sizes ( label, menu_items ( name ) )")
      .order("created_at", { ascending: false })
      .limit(15),
  ]);

  if (sizes.error) throw new Error(`Could not load stock: ${sizes.error.message}`);
  if (changes.error) throw new Error(`Could not load the stock log: ${changes.error.message}`);

  const rows = ((sizes.data ?? []) as unknown as SizeRow[]).sort(
    (a, b) =>
      a.menu_items.categories.sort_order - b.menu_items.categories.sort_order ||
      a.menu_items.sort_order - b.menu_items.sort_order ||
      a.sort_order - b.sort_order,
  );
  const tracked = rows.filter((row) => row.track_stock);
  const log = (changes.data ?? []) as unknown as ChangeRow[];

  return (
    <>
      <section aria-labelledby="sizes-title">
        <h2 id="sizes-title" className="sr-only">
          Stock by item
        </h2>
        <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
          {tracked.map((row) => {
            const name = `${row.menu_items.name}, ${row.label}`;
            return (
              <li key={row.id} className="grid gap-3 p-5 sm:grid-cols-[1fr_auto] sm:items-end">
                <div>
                  <h3 className="font-bold">{row.menu_items.name}</h3>
                  <p className="text-muted">
                    {row.label}
                    {!row.is_active && ", hidden from the menu"}
                  </p>
                  {row.stock === 0 && <p className="text-sm font-bold text-buoy">Sold out</p>}
                  {row.stock > 0 && row.stock <= 3 && <p className="text-sm font-bold text-sea">Running low</p>}
                </div>
                <StockRow sizeId={row.id} name={name} stock={row.stock} />
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-sm text-muted">
          Items that are never counted (like tea and water) aren&apos;t listed, because they can&apos;t run out.
        </p>
      </section>

      <section aria-labelledby="log-title">
        <h2 id="log-title" className="text-xl font-extrabold text-harbour">
          Recent stock changes
        </h2>
        {log.length === 0 ? (
          <p className="mt-2 text-muted">No changes yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white">
            {log.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3">
                <span>
                  {entry.item_sizes.menu_items.name} ({entry.item_sizes.label}){" "}
                  <span className={`font-bold tabular-nums ${entry.change < 0 ? "text-buoy" : "text-sea"}`}>
                    {entry.change > 0 ? `+${entry.change}` : entry.change}
                  </span>
                </span>
                <span className="text-muted">
                  {REASONS[entry.reason] ?? entry.reason}, {formatCafeTime(entry.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function StockPage() {
  return (
    <AdminShell>
      <h1 className="text-4xl font-extrabold tracking-tight text-harbour">Stock</h1>
      <Suspense fallback={<p className="text-muted" aria-busy="true">Loading stock…</p>}>
        <Stock />
      </Suspense>
    </AdminShell>
  );
}
