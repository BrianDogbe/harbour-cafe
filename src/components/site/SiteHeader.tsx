import Link from "next/link";
import { DemoBanner } from "@/components/DemoBanner";
import { BagLink } from "@/components/site/BagLink";
import { LogoMark } from "@/components/site/Logo";

// The top of every customer page: demo notice, logo, menu link and the bag.
export function SiteHeader() {
  return (
    <>
      <DemoBanner />
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-2.5">
          <Link href="/" className="flex min-h-11 items-center gap-2.5" aria-label="Harbour Café, home">
            <LogoMark />
            <span className="font-display text-xl font-extrabold tracking-tight text-harbour">Harbour Café</span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-2">
            <Link
              href="/#menu"
              className="hidden min-h-11 items-center rounded-full px-4 font-bold text-harbour hover:bg-mist sm:inline-flex"
            >
              Menu
            </Link>
            <BagLink />
          </nav>
        </div>
      </header>
    </>
  );
}
