"use client";

import { useActionState } from "react";
import { setAcceptingOrders, type ActionResult } from "@/app/actions/admin";

const initial: ActionResult = { ok: true, message: "" };

// Managers only: stop new orders for a while, then start them again.
export function PauseSwitch({ accepting }: { accepting: boolean }) {
  const [state, formAction, pending] = useActionState(setAcceptingOrders, initial);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-3">
      <input type="hidden" name="accepting" value={accepting ? "false" : "true"} />
      <p className="font-bold">{accepting ? "Taking orders." : "Orders are paused."}</p>
      <button
        type="submit"
        disabled={pending}
        className={`inline-flex min-h-11 items-center rounded-full px-5 font-bold disabled:opacity-60 ${
          accepting ? "border border-buoy text-buoy hover:bg-buoy hover:text-white" : "bg-harbour text-white hover:bg-harbour-deep"
        }`}
      >
        {pending ? "Saving…" : accepting ? "Pause orders" : "Start taking orders"}
      </button>
      {!state.ok && (
        <p role="alert" className="w-full text-sm font-bold text-buoy">
          {state.message}
        </p>
      )}
    </form>
  );
}
