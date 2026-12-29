import Image from "next/image";
import { getCafeStatus, getMenu } from "@/lib/menu";
import { formatPesewas } from "@/lib/money";

// The top of the home page: the café, whether it's open, and its best-known dish.
export async function HomeHero() {
  const [status, menu] = await Promise.all([getCafeStatus(), getMenu()]);
  const items = menu.flatMap((category) => category.items);
  const feature = items.find((item) => item.name.startsWith("Jollof") && item.image) ?? items.find((item) => item.image);
  const fromPrice = feature ? Math.min(...feature.sizes.map((size) => size.pricePesewas)) : null;

  const headline =
    status.state === "open"
      ? `Open now. Orders until ${status.closesAt}.`
      : status.state === "paused"
        ? "Not taking orders right now."
        : "Closed right now.";
  const detail =
    status.state === "open"
      ? "Order on your phone, then collect and pay at the counter."
      : status.state === "paused"
        ? "The kitchen has paused orders for a moment. The menu is still here to look at."
        : "You can still look at the menu. Ordering opens again during our hours.";

  return (
    <section aria-labelledby="hero-title" className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
      <div>
        <h1 id="hero-title" className="text-5xl font-extrabold tracking-tight text-harbour sm:text-6xl lg:text-7xl">
          Harbour Café
        </h1>
        <p className="mt-4 max-w-lg text-lg text-muted sm:text-xl">
          Coffee, breakfast and Ghanaian favourites by the water. Order ahead and skip the queue.
        </p>

        <div role="status" className="mt-7 rounded-2xl bg-harbour p-5 text-white sm:p-6">
          <p className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={`inline-block size-3.5 flex-none rounded-full ${
                status.state === "open" ? "bg-signal shadow-[0_0_0_6px_rgba(244,180,26,0.25)]" : "bg-white/40"
              }`}
            />
            <span className="font-display text-2xl font-bold">{headline}</span>
          </p>
          <p className="mt-2 text-white/80">{detail}</p>
          <a
            href="#menu"
            className="mt-5 inline-flex min-h-12 items-center rounded-full bg-signal px-6 font-bold text-harbour-deep hover:bg-white"
          >
            See the menu
          </a>
        </div>
      </div>

      {feature?.image && (
        <figure className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-line">
            <Image
              src={feature.image.url}
              alt={feature.image.alt}
              fill
              priority
              sizes="(min-width: 1024px) 520px, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="absolute bottom-4 left-4 rounded-xl bg-white/95 px-4 py-2.5 shadow-lg">
            <span className="block text-sm text-muted">Today&apos;s pick</span>
            <span className="block font-bold">
              {feature.name}
              {fromPrice !== null && <span className="font-normal text-muted">, from {formatPesewas(fromPrice)}</span>}
            </span>
          </figcaption>
        </figure>
      )}
    </section>
  );
}

export function HomeHeroSkeleton() {
  return (
    <div aria-busy="true" className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
      <div>
        <p className="text-5xl font-extrabold tracking-tight text-harbour sm:text-6xl lg:text-7xl">Harbour Café</p>
        <div className="mt-7 h-40 animate-pulse rounded-2xl bg-harbour/80" />
      </div>
      <div className="aspect-[4/3] animate-pulse rounded-3xl bg-line" />
    </div>
  );
}
