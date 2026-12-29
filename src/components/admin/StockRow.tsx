"use client";

import { useActionState, useId } from "react";
import { adjustStock, type ActionResult } from "@/app/actions/admin";

const initial: ActionResult = { ok: true, message: "" };

// Set a new stock number for one size. Every change is recorded with who made it.
export function StockRow({ sizeId, name, stock }: { sizeId: string; name: string; stock: number }) {
  const [state, formAction, pending] = useActionState(adjustStock, initial);
  const id = useId();

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="sizeId" value={sizeId} />
      <div>
        <label htmlFor={`${id}-stock`} className="block text-sm font-bold">
          In stock
        </label>
        <input
          id={`${id}-stock`}
          name="stock"
          type="number"
          inputMode="numeric"
          min={0}
          max={10000}
          step={1}
          required
          defaultValue={stock}
          aria-label={`Stock for ${name}`}
          className="mt-1 block min-h-11 w-24 rounded-lg border border-line bg-white px-3 tabular-nums"
        />
      </div>
      <div>
        <label htmlFor={`${id}-reason`} className="block text-sm font-bold">
          Why
        </label>
        <select
          id={`${id}-reason`}
          name="reason"
          defaultValue="restock"
          className="mt-1 block min-h-11 rounded-lg border border-line bg-white px-3"
        >
          <option value="restock">Restock</option>
          <option value="correction">Correction</option>
        </select>
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 items-center rounded-full bg-harbour px-5 font-bold text-white hover:bg-harbour-deep disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save"}
      </button>
      {state.message && (
        <p role={state.ok ? "status" : "alert"} className={`w-full text-sm font-bold ${state.ok ? "text-sea" : "text-buoy"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
