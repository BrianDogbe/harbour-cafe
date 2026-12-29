import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { getMenu } from "@/lib/menu";

export const metadata: Metadata = {
  title: "Photo credits",
};

async function Credits() {
  const menu = await getMenu();
  const photos = menu.flatMap((category) => category.items).filter((item) => item.image?.credit);

  return (
    <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-white">
      {photos.map((item) => (
        <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3">
          <span className="font-bold">{item.name}</span>
          <span className="text-muted">
            Photo by{" "}
            {item.image?.creditUrl ? (
              <a href={item.image.creditUrl} className="font-bold text-sea underline underline-offset-4">
                {item.image.credit} on Unsplash
              </a>
            ) : (
              item.image?.credit
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function CreditsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
        <h1 className="text-4xl font-extrabold tracking-tight text-harbour">Photo credits</h1>
        <p className="mt-3 text-muted">
          Harbour Café is a made-up café, so its dishes are shown with photos from{" "}
          <a href="https://unsplash.com" className="font-bold text-sea underline underline-offset-4">
            Unsplash
          </a>
          , free to use under the{" "}
          <a href="https://unsplash.com/license" className="font-bold text-sea underline underline-offset-4">
            Unsplash License
          </a>
          . Thank you to these photographers.
        </p>
        <Suspense fallback={<div aria-busy="true" className="mt-6 h-96 animate-pulse rounded-2xl bg-line/60" />}>
          <Credits />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
