"use client";

import { useActionState, useState } from "react";
import { changeOrderStatus, type ActionResult } from "@/app/actions/admin";
import { NEXT_STEP, type OrderStatus } from "@/lib/order-status";

const initial: ActionResult = { ok: true, message: "" };

// The next step for an order, and a cancel button that asks once more before cancelling.
export function OrderActions({ orderId, orderNumber, status }: { orderId: string; orderNumber: string; status: OrderStatus }) {
  const [state, formAction, pending] = useActionState(changeOrderStatus, initial);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const next = NEXT_STEP[status];

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {next && !confirmCancel && (
          <form action={formAction}>
            <input type="hidden" name="orderId" value={orderId} />
            <input type="hidden" name="status" value={next.status} />
            <button
              type="submit"
              disabled={pending}
              className="inline-flex min-h-11 items-center rounded-full bg-harbour px-5 font-bold text-white hover:bg-harbour-deep disabled:opacity-60"
            >
              {pending ? "Saving…" : next.action}
            </button>
          </form>
        )}

        {confirmCancel ? (
          <form action={formAction} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="orderId" value={orderId} />
            <input type="hidden" name="status" value="cancelled" />
            <span className="font-bold">Cancel {orderNumber}? Its stock goes back on the menu.</span>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex min-h-11 items-center rounded-full bg-buoy px-5 font-bold text-white disabled:opacity-60"
            >
              Cancel {orderNumber}
            </button>
            <button
              type="button"
              onClick={() => setConfirmCancel(false)}
              className="inline-flex min-h-11 items-center rounded-full border border-line px-5 font-bold"
            >
              Keep order
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmCancel(true)}
            className="inline-flex min-h-11 items-center rounded-full border border-buoy px-5 font-bold text-buoy hover:bg-buoy hover:text-white"
          >
            Cancel order
          </button>
        )}
      </div>
      {!state.ok && (
        <p role="alert" className="text-sm font-bold text-buoy">
          {state.message}
        </p>
      )}
    </div>
  );
}
