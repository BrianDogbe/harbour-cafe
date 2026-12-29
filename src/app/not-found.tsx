import Link from "next/link";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-20 text-center">
        <p className="font-display text-7xl font-extrabold text-signal">404</p>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-harbour">This page isn&apos;t on the menu</h1>
        <p className="mx-auto mt-3 max-w-md text-muted">
          The link may be old or mistyped. If you were looking for an order, check the link you were given.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-12 items-center rounded-full bg-harbour px-6 font-bold text-white hover:bg-harbour-deep"
        >
          Back to the menu
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
