import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";

// What the menu page needs. Exact stock numbers stay on the server:
// the page only learns whether a size is sold out or nearly gone.
export type MenuSize = {
  id: string;
  label: string;
  pricePesewas: number;
  soldOut: boolean;
  fewLeft: number | null; // set when 3 or fewer are left
};

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  image: { url: string; alt: string; credit: string | null; creditUrl: string | null } | null;
  sizes: MenuSize[];
};

export type MenuCategory = {
  id: string;
  name: string;
  items: MenuItem[];
};

type SizeRow = {
  id: string;
  label: string;
  price_pesewas: number;
  track_stock: boolean;
  stock: number;
  sort_order: number;
};
type ItemRow = {
  id: string;
  name: string;
  description: string;
  sort_order: number;
  image_url: string | null;
  image_alt: string;
  image_credit: string | null;
  image_credit_url: string | null;
  item_sizes: SizeRow[];
};
type CategoryRow = { id: string; name: string; sort_order: number; menu_items: ItemRow[] };

const bySortOrder = (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order;

// cache(): the hero, menu and footer share one database read per visit.
export const getMenu = cache(async function getMenu(): Promise<MenuCategory[]> {
  // Stock changes all the time, so read it fresh on every visit instead of at build time.
  await connection();

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select(
      "id, name, sort_order, menu_items ( id, name, description, sort_order, image_url, image_alt, image_credit, image_credit_url, item_sizes ( id, label, price_pesewas, track_stock, stock, sort_order ) )",
    );

  if (error) {
    throw new Error(`Could not load the menu: ${error.message}`);
  }

  const rows = (data ?? []) as unknown as CategoryRow[];

  return [...rows]
    .sort(bySortOrder)
    .map((category) => ({
      id: category.id,
      name: category.name,
      items: [...category.menu_items]
        .sort(bySortOrder)
        .map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          image: item.image_url
            ? { url: item.image_url, alt: item.image_alt, credit: item.image_credit, creditUrl: item.image_credit_url }
            : null,
          sizes: [...item.item_sizes].sort(bySortOrder).map((size) => ({
            id: size.id,
            label: size.label,
            pricePesewas: size.price_pesewas,
            soldOut: size.track_stock && size.stock <= 0,
            fewLeft: size.track_stock && size.stock > 0 && size.stock <= 3 ? size.stock : null,
          })),
        }))
        .filter((item) => item.sizes.length > 0),
    }))
    .filter((category) => category.items.length > 0);
});

export type CafeStatus = {
  name: string;
  state: "open" | "closed" | "paused";
  closesAt: string | null; // today's closing time, e.g. "22:00"
  hours: { day: string; text: string }[];
};

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const hhmm = (time: string) => time.slice(0, 5);

export const getCafeStatus = cache(async function getCafeStatus(): Promise<CafeStatus> {
  await connection();

  const supabase = createPublicClient();
  const [settings, hours, open] = await Promise.all([
    supabase.from("cafe_settings").select("cafe_name, time_zone, accepting_orders").single(),
    supabase.from("opening_hours").select("weekday, is_open, opens_at, closes_at").order("weekday"),
    supabase.rpc("is_open_now"),
  ]);

  if (settings.error) throw new Error(`Could not load the café settings: ${settings.error.message}`);
  if (hours.error) throw new Error(`Could not load the opening hours: ${hours.error.message}`);
  if (open.error) throw new Error(`Could not check the opening hours: ${open.error.message}`);

  const { cafe_name, time_zone, accepting_orders } = settings.data as {
    cafe_name: string;
    time_zone: string;
    accepting_orders: boolean;
  };
  const hourRows = (hours.data ?? []) as {
    weekday: number;
    is_open: boolean;
    opens_at: string;
    closes_at: string;
  }[];

  // Today's day of the week in the café's own time zone, not the server's.
  const todayName = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: time_zone }).format(new Date());
  const today = hourRows.find((row) => DAY_NAMES[row.weekday] === todayName);

  const isOpen = open.data === true;
  const state = !accepting_orders ? "paused" : isOpen ? "open" : "closed";

  // Monday first, Sunday last, the way most people read a week.
  const weekOrder = [1, 2, 3, 4, 5, 6, 0];
  return {
    name: cafe_name,
    state,
    closesAt: state === "open" && today ? hhmm(today.closes_at) : null,
    hours: weekOrder
      .map((weekday) => hourRows.find((row) => row.weekday === weekday))
      .filter((row) => row !== undefined)
      .map((row) => ({
        day: DAY_NAMES[row.weekday],
        text: row.is_open ? `${hhmm(row.opens_at)} – ${hhmm(row.closes_at)}` : "Closed",
      })),
  };
});
