import type { Metadata } from "next";
import Link from "next/link";
import PlainPage from "@/components/content/PlainPage";
import { getPublicSettings } from "@/lib/content/service";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Terms of sale",
  description: "Prices, VAT, minimum orders, payment, made-to-order items, delivery and returns when you buy from A&N Trimmings.",
  alternates: { canonical: "/terms" },
};

// PLACEHOLDER: a plain summary of how this website sells (VAT, minimum
// order and payment methods come from the admin settings). The client's own
// terms and conditions must replace it before launch.
export default async function TermsPage() {
  const { vatRate, minOrderValue, retailMinOrderValue, payments } = await getPublicSettings();
  const methods = [
    payments.card && "card",
    payments.wallets && "Apple Pay and Google Pay",
    payments.paypal && "PayPal",
    payments.bankTransfer && "bank transfer",
  ].filter(Boolean) as string[];
  const methodList = methods.length > 1 ? `${methods.slice(0, -1).join(", ")} or ${methods[methods.length - 1]}` : (methods[0] ?? "the methods shown at checkout");

  return (
    <PlainPage
      eyebrow="Buying from us"
      title="Terms of sale"
      intro="How prices, payment, made-to-order items, delivery and returns work when you order from A&N Trimmings."
      sections={[
        {
          title: "Prices and VAT",
          body: (
            <>
              <p>Prices are shown excluding VAT unless you switch the price display to include it. VAT is added at checkout at {Math.round(vatRate * 100)}%.</p>
              <p>Quantity prices apply to each product and are worked out from the quantity of that product in your basket.</p>
            </>
          ),
        },
        {
          title: "Minimum orders",
          body: (
            <p>
              {minOrderValue > 0 ? `Trade orders start at ${formatPrice(minOrderValue)} excluding VAT.` : "There is no minimum order value for trade orders."}{" "}
              {retailMinOrderValue > 0 ? `Retail orders start at ${formatPrice(retailMinOrderValue)} excluding VAT.` : "Retail orders have no minimum value."} Some
              products have a minimum quantity, shown on the product page.
            </p>
          ),
        },
        {
          title: "Payment",
          body: (
            <p>
              You can pay by {methodList}.{payments.account ? " Approved trade accounts can also pay on account, on the terms agreed with us." : ""}
            </p>
          ),
        },
        {
          title: "Made-to-order items",
          body: (
            <p>
              Items cut to length, colour matched or branded for you are made after you order and are dispatched in 3 to 4 weeks. Your quotation shows the date.
              They can&apos;t be returned unless they&apos;re faulty.
            </p>
          ),
        },
        {
          title: "Delivery and returns",
          body: (
            <p>
              Delivery prices, times and how to send something back are on the <Link href="/delivery-and-returns">delivery and returns</Link> page.
            </p>
          ),
        },
        {
          title: "Questions",
          body: (
            <p>
              <Link href="/contact">Contact us</Link> about an order or these terms. We reply within one working day.
            </p>
          ),
        },
      ]}
    />
  );
}
