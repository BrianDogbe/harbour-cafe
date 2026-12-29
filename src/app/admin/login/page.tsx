import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = {
  title: "Staff sign in",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 py-16">
      <h1 className="text-4xl font-extrabold tracking-tight text-harbour">Staff sign in</h1>
      <p className="mt-2 text-muted">For Harbour Café staff only. Customers don&apos;t need an account.</p>
      <LoginForm />
      <p className="mt-8">
        <Link href="/" className="font-bold text-harbour underline underline-offset-4">
          Back to the menu
        </Link>
      </p>
    </main>
  );
}
