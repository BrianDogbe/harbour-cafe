import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/actions/admin";
import { getStaff } from "@/lib/staff";

// The frame around every staff page: café name, links, and who is signed in.
export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="bg-harbour-deep text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <p className="font-display text-lg font-extrabold">Harbour Café staff</p>
          <nav aria-label="Staff" className="flex items-center gap-1">
            <Link href="/admin" className="inline-flex min-h-11 items-center rounded-lg px-3 font-bold hover:bg-white/10">
              Orders
            </Link>
            <Link
              href="/admin/stock"
              className="inline-flex min-h-11 items-center rounded-lg px-3 font-bold hover:bg-white/10"
            >
              Stock
            </Link>
            <Suspense fallback={null}>
              <SignedInAs />
            </Suspense>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-5 py-8">{children}</main>
    </>
  );
}

async function SignedInAs() {
  const staff = await getStaff();
  if (!staff) return null;
  return (
    <form action={signOut} className="ml-2 flex items-center gap-2 border-l border-white/20 pl-3">
      <span className="hidden text-sm text-white/75 sm:inline">
        {staff.name} ({staff.role})
      </span>
      <button type="submit" className="inline-flex min-h-11 items-center rounded-lg px-3 font-bold hover:bg-white/10">
        Sign out
      </button>
    </form>
  );
}
