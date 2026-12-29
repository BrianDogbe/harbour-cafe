export type OrderStatus = "received" | "preparing" | "ready" | "collected" | "cancelled";

// Words for customers and staff, and the one step that comes next.
export const STATUS_TEXT: Record<OrderStatus, { label: string; customer: string }> = {
  received: { label: "Received", customer: "The kitchen has your order." },
  preparing: { label: "Preparing", customer: "Your order is being prepared." },
  ready: { label: "Ready to collect", customer: "Your order is ready. Collect it at the counter." },
  collected: { label: "Collected", customer: "You've collected this order. Enjoy!" },
  cancelled: { label: "Cancelled", customer: "This order was cancelled. Nothing is owed." },
};

export const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; action: string }>> = {
  received: { status: "preparing", action: "Start preparing" },
  preparing: { status: "ready", action: "Mark ready" },
  ready: { status: "collected", action: "Mark collected" },
};

export const ACTIVE_STATUSES: OrderStatus[] = ["received", "preparing", "ready"];
