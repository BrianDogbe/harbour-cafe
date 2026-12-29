import Link from "next/link";
import { Suspense } from "react";
import { LogoMark } from "@/components/site/Logo";
import { getCafeStatus } from "@/lib/menu";

const REPO_URL = "https://github.com/BrianDogbe/harbour-cafe";
const PORTFOLIO_URL = "https://briandogbe.vercel.app";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-harbour-deep text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="flex items-center gap-2.5 font-display text-xl font-extrabold text-white">
            <LogoMark /> Harbour Café
          </p>
          <p className="mt-4 max-w-sm">
            A made-up café by the water, built by Brian Dela Dogbe to show a real ordering system: live stock, a
            checkout where the database sets every price, and a staff dashboard.
          </p>
        </div>

        <div>
          <h2 className="font-display text-lg font-bold text-white">Opening hours</h2>
          <Suspense fallback={<p className="mt-3">Ghana time (GMT)</p>}>
            <FooterHours />
          </Suspense>
        </div>

        <nav aria-labelledby="footer-links">
          <h2 id="footer-links" className="font-display text-lg font-bold text-white">
            Links
          </h2>
          <ul className="mt-3 space-y-1">
            <FooterLink href="/#menu">Menu</FooterLink>
            <FooterLink href="/bag">Your bag</FooterLink>
            <FooterLink href="/credits">Photo credits</FooterLink>
            <FooterLink href="/admin/login">Staff sign in</FooterLink>
            <FooterLink href={REPO_URL} external>
              Code on GitHub
            </FooterLink>
            <FooterLink href={PORTFOLIO_URL} external>
              Brian&apos;s portfolio
            </FooterLink>
          </ul>
        </nav>
      </div>
      <p className="border-t border-white/10 px-5 py-5 text-center text-sm text-white/60">
        Demo only. The café, menu and orders are made up. Photos from Unsplash.
      </p>
    </footer>
  );
}

function FooterLink({ href, external, children }: { href: string; external?: boolean; children: React.ReactNode }) {
  const className = "inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline";
  return (
    <li>
      {external ? (
        <a href={href} className={className}>
          {children}
        </a>
      ) : (
        <Link href={href} className={className}>
          {children}
        </Link>
      )}
    </li>
  );
}

async function FooterHours() {
  const status = await getCafeStatus();
  return (
    <>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1">
        {status.hours.map((row) => (
          <div key={row.day} className="contents">
            <dt>{row.day}</dt>
            <dd className="tabular-nums text-white">{row.text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-white/60">Ghana time (GMT)</p>
    </>
  );
}
