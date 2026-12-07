import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getSiteSettings } from "@/services/settings";
import { getCurrentUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db/connect";
import { Address } from "@/models";
import { isPaymentConfigured, paymentMode } from "@/lib/payments/sslcommerz";

const PAYMENT_NOTICES: Record<string, string> = {
  failed: "Your payment did not go through. No money was taken — you can try again or pay cash on delivery.",
  cancelled: "You cancelled the payment. Your order is still saved — pay online again or choose cash on delivery.",
  invalid: "We could not verify that payment attempt. Please try again.",
  error: "The payment could not be confirmed. Contact us with your order number if money left your account.",
};

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Secure checkout — Cash on Delivery across Bangladesh.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>;
}) {
  const [settings, user, params] = await Promise.all([getSiteSettings(), getCurrentUser(), searchParams]);

  // An order always belongs to an account — no guest checkout.
  if (!user) redirect("/login?next=%2Fcheckout");
  const paymentNotice = params.payment ? PAYMENT_NOTICES[params.payment] : undefined;

  let defaultAddress: { address: string; district: string; city: string } | undefined;
  if (user) {
    await connectDB();
    const address = await Address.findOne({ user: user._id }).sort({ isDefault: -1 }).lean();
    if (address) {
      defaultAddress = { address: address.address, district: address.district, city: address.city };
    }
  }

  return (
    <div className="container-x pb-24 pt-28 md:pt-36">
      <header className="mb-10">
        <p className="eyebrow text-brown">Almost there</p>
        <h1 className="mt-2 font-serif text-[clamp(1.9rem,4vw,2.8rem)]">Checkout</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          Delivering across Bangladesh.{" "}
          {settings.store.codEnabled
            ? "Cash on Delivery available on every order."
            : "Pay by bKash, Nagad or bank transfer — we confirm every order by phone."}
        </p>
      </header>
      <CheckoutForm
        codEnabled={settings.store.codEnabled}
        onlinePaymentEnabled={isPaymentConfigured() && settings.store.gatewayEnabled}
        onlinePaymentTestMode={paymentMode() === "test"}
        manualPayments={settings.payments}
        paymentNotice={paymentNotice}
        defaultValues={{
          name: user?.name,
          phone: user?.phone,
          email: user?.email,
          ...(defaultAddress ?? {}),
        }}
      />
    </div>
  );
}
