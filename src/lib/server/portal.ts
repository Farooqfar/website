import "server-only";
import { readStore } from "@/lib/server/store";
import type { Customer, Order, Quote } from "@/lib/store/types";

// Read side of the customer account and the trade portal. Everything is
// scoped to the signed-in customer: an order or quote that isn't theirs is
// treated as not found.

const OPEN: Order["status"][] = ["awaiting_payment", "paid", "processing", "on_account", "shipped"];

export const isOpen = (o: Order) => OPEN.includes(o.status);

export async function ordersFor(customer: Pick<Customer, "id">): Promise<Order[]> {
  return (await readStore())
    .orders.filter((o) => o.customer.userId === customer.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function orderFor(customer: Pick<Customer, "id">, orderId: string): Promise<Order | null> {
  return (await readStore()).orders.find((o) => o.id === orderId && o.customer.userId === customer.id) ?? null;
}

export async function quotesFor(customer: Pick<Customer, "id" | "email">): Promise<Quote[]> {
  const email = customer.email.toLowerCase();
  return (await readStore())
    .quotes.filter((q) => q.customer.userId === customer.id || q.customer.email.toLowerCase() === email)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// Orders placed on account and not yet paid count against the credit limit
export function creditUsed(orders: Order[]) {
  return orders
    .filter((o) => o.payment.status === "on_account" && o.status !== "cancelled" && o.status !== "refunded")
    .reduce((sum, o) => sum + o.total, 0);
}

export function spentSince(orders: Order[], since: Date) {
  return orders
    .filter((o) => new Date(o.createdAt) >= since && o.status !== "cancelled" && o.status !== "refunded")
    .reduce((sum, o) => sum + o.subtotal - o.discount, 0);
}

// Invoice due date: 30 days for orders on account, otherwise paid at checkout
export function dueDate(order: Order) {
  if (order.payment.method !== "account") return null;
  const d = new Date(order.createdAt);
  d.setDate(d.getDate() + 30);
  return d.toISOString();
}

// The prefix is set under Payments and VAT in the admin: read it once with
// invoicePrefix(), then number each invoice
export async function invoicePrefix(): Promise<string> {
  return (await readStore()).settings.invoicePrefix || "INV-";
}

export const invoiceNumber = (order: Order, prefix: string) => `${prefix}${order.id.replace("AN-", "")}`;
