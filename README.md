# Harbour Café

A demo ordering site for a made-up café: a live menu with stock, a bag kept on the customer's phone,
a checkout where **the database sets every price**, and a private staff area for orders and stock.

Built by [Brian Dela Dogbe](https://briandogbe.vercel.app) to show how I build ordering systems.
The café, menu and orders are not real, and nothing is paid. The demo resets itself every night.

**Live demo:** _add the Vercel link here_

## What it does

**Customers**
- Browse the menu by category, with photos, sizes, prices, "Sold out" and "Only 3 left".
  Pick a size and add it to the bag with one button.
- Add to a bag that's saved on the phone and stays in step across tabs.
- See the bag rechecked against the live menu: changed prices, items that sold out or left the menu,
  and amounts larger than what's left are all flagged before ordering.
- Order with a name, a Ghana phone number and an optional note, then get a receipt with an order number.
- Follow the order on the receipt (received, preparing, ready, collected). It updates by itself.

**Staff** (private, signed in)
- Work from a kitchen board with three columns (new, preparing, ready to collect) that updates
  by itself every 15 seconds, and move each order along until it's collected.
- Cancel an order, which puts its stock back.
- Find an item and restock or correct it, with every change logged with who made it.
- Managers can also pause new orders.

## How the checkout stays honest

The browser only ever sends **which sizes and how many**. Everything that matters happens in one
PostgreSQL function, `place_order`, inside a single transaction:

1. Checks the café is open (in Ghana time) and not paused.
2. Looks up every price itself. A price sent by the browser is ignored.
3. Locks each item's stock row (`for update`), in a fixed order so two checkouts can't deadlock,
   so two customers can't both buy the last portion.
4. Saves the order and its lines, takes the stock, and logs the change, or does nothing at all if any check fails.

Money is stored as whole pesewas (GH₵ 1 = 100 pesewas), so there's no rounding.
Only the server can call `place_order`. Before it does, it limits each phone number to 3 orders in
10 minutes and the whole café to 40 orders in 5 minutes, so fake orders can't use up the stock.

I wrote about this approach in [Never let the browser set the price](https://briandogbe.vercel.app/writing/never-let-the-browser-set-the-price).

## Who can do what

Enforced by PostgreSQL grants and row-level security, not by hiding buttons:

| | Visitor | Signed in, not staff | Staff | Manager |
|---|---|---|---|---|
| Read the menu and hours | ✓ | ✓ | ✓ (incl. hidden items) | ✓ |
| Place an order | Through the server only | Through the server only | Through the server only | Through the server only |
| See orders and the stock log | | | ✓ | ✓ |
| Move orders along, cancel them | | | ✓ | ✓ |
| Restock or correct stock (logged) | | | ✓ | ✓ |
| Change prices and the menu | | | | ✓ |
| Pause orders | | | | ✓ |
| Set stock without a log entry, edit order totals, delete orders, make anyone staff | | | | |

## Tests

- `npm test` runs the unit tests (Vitest): the bag, the bag recheck, phone numbers and the checkout form.
- `supabase/tests/permissions.sql` runs **38 checks** inside the database as each kind of user, trying to
  break the rules above: reading orders as a visitor, setting stock directly, skipping order steps,
  sending a fake price, ordering more than is in stock, and more. It undoes everything when it finishes.
  Run it in the Supabase SQL Editor. It ends with `PASS: all 38 checks passed` or names the rule that failed.

## Photos

Dish photos are from [Unsplash](https://unsplash.com), used under the Unsplash License.
Each photographer is credited on the site's [photo credits](src/app/credits/page.tsx) page.

## Built with

Next.js 16 (App Router, Cache Components, Server Actions), React 19, TypeScript, Tailwind CSS 4,
Supabase (PostgreSQL, Auth, row-level security), Zod and Vitest. Deployed on Vercel.

## Project layout

```
src/app/                 pages: menu, bag, order receipt, staff area, server actions
src/components/          menu, bag and staff components
src/lib/                 bag rules, checkout checks, money, menu and staff data
src/proxy.ts             keeps the staff sign-in fresh on /admin pages
supabase/migrations/     tables, functions, security rules, nightly reset, dish photos
supabase/seed.sql        the made-up menu
supabase/tests/          permission and checkout tests
tests/                   unit tests
```

## Run it yourself

1. Create a Supabase project. In the SQL Editor, run the files in `supabase/migrations/` in order,
   (`0001` to `0005`), then `supabase/seed.sql`.
2. Copy `.env.example` to `.env.local` and fill in your project's URL and keys.
3. `npm install`, then `npm run dev`, and open http://localhost:3000.
4. To use the staff area, add a user under **Authentication → Users**, then add them to the staff list:
   ```sql
   insert into public.staff (user_id, role, display_name)
   select id, 'manager', 'Your name' from auth.users where email = 'you@example.com';
   ```
5. Optional, for a public demo: turn on the `pg_cron` extension and reset the demo nightly at 03:00:
   ```sql
   select cron.schedule('reset-harbour-cafe-demo', '0 3 * * *', 'select public.reset_demo_data()');
   ```
