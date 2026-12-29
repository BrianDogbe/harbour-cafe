"use client";

import { useActionState } from "react";
import { signIn, type ActionResult } from "@/app/actions/admin";

const initial: ActionResult = { ok: true, message: "" };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initial);

  return (
    <form action={formAction} className="mt-6 space-y-5">
      <div>
        <label htmlFor="email" className="font-bold">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="mt-1.5 block min-h-11 w-full rounded-lg border border-line bg-white px-3.5 py-2.5"
        />
      </div>
      <div>
        <label htmlFor="password" className="font-bold">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-1.5 block min-h-11 w-full rounded-lg border border-line bg-white px-3.5 py-2.5"
        />
      </div>
      {!state.ok && (
        <p role="alert" className="rounded-lg border-l-4 border-buoy bg-mist p-4 font-bold">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-harbour px-6 text-lg font-bold text-white hover:bg-harbour-deep disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
