import { CategoryNav } from "@/components/menu/CategoryNav";
import { DishCard } from "@/components/menu/DishCard";
import { getMenu } from "@/lib/menu";

// The full menu, read fresh from the database on every visit.
export async function MenuList() {
  const menu = await getMenu();

  if (menu.length === 0) {
    return <p className="text-muted">The menu is empty right now. Please check back soon.</p>;
  }

  return (
    <>
      <CategoryNav categories={menu.map(({ id, name }) => ({ id, name }))} />
      <div className="mt-8 space-y-14">
        {menu.map((category, categoryIndex) => (
          <section key={category.id} id={`cat-${category.id}`} aria-labelledby={`cat-${category.id}-title`} className="scroll-mt-36">
            <h2 id={`cat-${category.id}-title`} className="text-3xl font-extrabold tracking-tight text-harbour">
              {category.name}
            </h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {category.items.map((item, itemIndex) => (
                <DishCard key={item.id} item={item} priority={categoryIndex === 0 && itemIndex < 3} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

// Card-shaped placeholders while the menu loads.
export function MenuSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the menu">
      <div className="flex gap-2 py-3">
        {[0, 1, 2, 3].map((n) => (
          <div key={n} className="h-11 w-32 animate-pulse rounded-full bg-line/70" />
        ))}
      </div>
      <div className="mt-8 h-9 w-56 animate-pulse rounded-lg bg-line/70" />
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((n) => (
          <div key={n} className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="aspect-[4/3] animate-pulse bg-line/60" />
            <div className="space-y-3 p-5">
              <div className="h-6 w-2/3 animate-pulse rounded bg-line/70" />
              <div className="h-4 w-full animate-pulse rounded bg-line/50" />
              <div className="h-12 w-full animate-pulse rounded-full bg-line/60" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
