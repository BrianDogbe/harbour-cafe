import { AddToBag } from "@/components/bag/AddToBag";
import { formatPesewas } from "@/lib/money";
import { getMenu } from "@/lib/menu";

// The full menu, read fresh from the database on every visit.
export async function MenuList() {
  const menu = await getMenu();

  if (menu.length === 0) {
    return <p className="text-muted">The menu is empty right now. Please check back soon.</p>;
  }

  return (
    <div className="space-y-12">
      {menu.map((category) => (
        <section key={category.id} aria-labelledby={`cat-${category.id}`}>
          <h2 id={`cat-${category.id}`} className="border-b-2 border-harbour pb-2 text-2xl font-extrabold text-harbour">
            {category.name}
          </h2>
          <ul className="divide-y divide-line">
            {category.items.map((item) => (
              <li key={item.id} className="grid gap-3 py-5 sm:grid-cols-[1fr_auto] sm:gap-8">
                <div>
                  <h3 className="text-lg font-bold">{item.name}</h3>
                  {item.description && <p className="mt-1 text-muted">{item.description}</p>}
                </div>
                <ul className="flex flex-wrap gap-2 sm:justify-end" aria-label={`${item.name} sizes`}>
                  {item.sizes.map((size) => (
                    <li
                      key={size.id}
                      className={`min-w-32 rounded-xl border px-3.5 py-2.5 ${
                        size.soldOut ? "border-line bg-white/50 text-muted" : "border-line bg-white"
                      }`}
                    >
                      <span className="block text-sm">{size.label}</span>
                      <span className={`block font-bold tabular-nums ${size.soldOut ? "line-through" : ""}`}>
                        {formatPesewas(size.pricePesewas)}
                      </span>
                      {size.soldOut && <span className="block text-sm font-bold text-buoy">Sold out</span>}
                      {size.fewLeft !== null && (
                        <span className="block text-sm font-bold text-sea">Only {size.fewLeft} left</span>
                      )}
                      {!size.soldOut && (
                        <AddToBag
                          sizeId={size.id}
                          itemName={item.name}
                          sizeLabel={size.label}
                          pricePesewas={size.pricePesewas}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function MenuSkeleton() {
  return (
    <p className="text-muted" aria-busy="true">
      Loading the menu…
    </p>
  );
}
