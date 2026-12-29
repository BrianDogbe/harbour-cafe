"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId } from "react";
import { placeOrder, type CheckoutState } from "@/app/actions/checkout";

type Props = {
  itemsJson: string; // only size ids and quantities
  canOrder: boolean;
};

const initialState: CheckoutState = { status: "idle" };

export function CheckoutForm({ itemsJson, canOrder }: Props) {
  const [state, formAction, pending] = useActionState(placeOrder, initialState);
  const router = useRouter();
  const ids = { name: useId(), phone: useId(), note: useId() };

  // On success, open the receipt. The receipt page empties the bag.
  useEffect(() => {
    if (state.status === "ok") {
      router.replace(`/order/${state.orderId}?new=1`);
    }
  }, [state, router]);

  const errors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : { name: "", phone: "", note: "" };
  const placed = state.status === "ok";

  const inputClass =
    "mt-1.5 block min-h-11 w-full rounded-lg border bg-white px-3.5 py-2.5 text-ink placeholder:text-muted/70";
  const borderFor = (field: keyof typeof ids) => (errors[field] ? "border-buoy" : "border-line");

  return (
    <section aria-labelledby="details-title" className="rounded-2xl border border-line bg-white p-6">
      <h2 id="details-title" className="text-2xl font-extrabold text-harbour">
        Your details
      </h2>
      <p className="mt-1 text-muted">So the café knows whose order it is when you collect it.</p>

      <form action={formAction} className="mt-5 space-y-5" noValidate>
        <input type="hidden" name="items" value={itemsJson} />

        {/* A trap for bots: hidden from people and screen readers, so only bots fill it in. */}
        <div className="hidden" aria-hidden="true">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div>
          <label htmlFor={ids.name} className="font-bold">
            Name
          </label>
          <input
            id={ids.name}
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={60}
            defaultValue={values.name}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? `${ids.name}-error` : undefined}
            className={`${inputClass} ${borderFor("name")}`}
          />
          {errors.name && (
            <p id={`${ids.name}-error`} className="mt-1.5 text-sm font-bold text-buoy">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={ids.phone} className="font-bold">
            Phone number
          </label>
          <p id={`${ids.phone}-hint`} className="text-sm text-muted">
            A Ghana number, like 024 123 4567. The café calls it only if there&apos;s a problem.
          </p>
          <input
            id={ids.phone}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            maxLength={20}
            defaultValue={values.phone}
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={`${ids.phone}-hint${errors.phone ? ` ${ids.phone}-error` : ""}`}
            className={`${inputClass} ${borderFor("phone")}`}
          />
          {errors.phone && (
            <p id={`${ids.phone}-error`} className="mt-1.5 text-sm font-bold text-buoy">
              {errors.phone}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={ids.note} className="font-bold">
            Note for the kitchen <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id={ids.note}
            name="note"
            rows={3}
            maxLength={300}
            defaultValue={values.note}
            placeholder="For example: no pepper, please"
            aria-invalid={errors.note ? true : undefined}
            aria-describedby={errors.note ? `${ids.note}-error` : undefined}
            className={`${inputClass} ${borderFor("note")}`}
          />
          {errors.note && (
            <p id={`${ids.note}-error`} className="mt-1.5 text-sm font-bold text-buoy">
              {errors.note}
            </p>
          )}
        </div>

        {state.status === "error" && (
          <p role="alert" className="rounded-lg border-l-4 border-buoy bg-mist p-4 font-bold">
            {state.message}
          </p>
        )}

        <button
          type="submit"
          disabled={!canOrder || pending || placed}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-signal px-6 text-lg font-bold text-harbour-deep hover:bg-harbour hover:text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-signal disabled:hover:text-harbour-deep"
        >
          {placed ? "Order placed. Opening your receipt…" : pending ? "Placing your order…" : "Place order"}
        </button>
        {!canOrder && <p className="text-sm text-muted">Fix the items marked in your bag, or wait for the café to open, to order.</p>}
      </form>
    </section>
  );
}
