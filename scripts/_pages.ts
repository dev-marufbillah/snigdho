/**
 * Writes the four policy pages (shipping, return & refund, privacy, terms) with full, launch-ready
 * copy.   npx tsx scripts/_pages.ts
 *
 * They already existed as stubs (3–5 lines each) reachable only at /p/<slug>, so the footer links
 * 404'd and the legal text was too thin to publish. The copy below covers what a Bangladeshi
 * online store is expected to state: delivery charges and timelines, the 7-day exchange window,
 * COD, what data is collected, and the consumer-rights framing. Editable afterwards in
 * Admin → Pages like any other page.
 */
import { config } from "dotenv";
import mongoose from "mongoose";

config({ path: ".env.local" });
config();

const PAGES = [
  {
    slug: "shipping-policy",
    title: "Shipping Policy",
    excerpt: "Where we deliver, what it costs and how long it takes.",
    metaTitle: "Shipping Policy — SNIGDHO FASHION",
    metaDescription: "Delivery charges, timelines and coverage for orders across Bangladesh.",
    content: `## Delivery coverage

We currently deliver to **all 64 districts of Bangladesh** through our courier partners. We do not ship internationally yet — if that changes, this page will say so first.

## Delivery charges

- **Inside Dhaka:** ৳70
- **Outside Dhaka:** ৳130
- **Free delivery** on orders over ৳3,000, anywhere in Bangladesh

The charge is shown in your bag and again on the checkout page before you confirm, so the total you see is the total you pay.

## How long it takes

- **Inside Dhaka:** 1–2 working days
- **Outside Dhaka:** 3–5 working days

Orders placed after 16:00, or on a Friday or a public holiday, are handed to the courier on the next working day. During a launch or a sale, add one extra day — we will message you if anything slips.

## Tracking your order

Every order gets an order number and a tracking code. You can follow it any time at **Track Order** using your order number and the phone number you checked out with. We also send a message when the parcel leaves our studio and again when it is out for delivery.

## Cash on Delivery

Cash on Delivery is available on every order. Please keep the exact amount ready — our riders do not always carry change. Online payment (bKash, Nagad, card and bank) will be offered on the same page once our payment gateway goes live.

## If nobody is available

Our rider will call the number you gave us. After two failed attempts the parcel comes back to us and we will contact you to re-arrange delivery; a second delivery may carry a fresh charge.

## Wrong or incomplete address

Please double-check your phone number and address at checkout. If you notice a mistake, message us on WhatsApp with your order number as soon as possible — we can usually correct it before dispatch.

## Damaged parcel

If the outer packaging arrives damaged, please tell the rider and photograph the parcel before opening it, then contact us within 24 hours. See our Return & Refund Policy for the next step.`,
  },
  {
    slug: "return-refund-policy",
    title: "Return & Refund Policy",
    excerpt: "Seven days to exchange, and how refunds work.",
    metaTitle: "Return & Refund Policy — SNIGDHO FASHION",
    metaDescription: "Exchange within 7 days, refund timelines and what is not eligible.",
    content: `## The short version

You have **7 days** from the day your parcel arrives to ask for an exchange or a refund. The piece must be unworn, unwashed and still carry its tags and original packaging.

## Exchange

- **Size exchange** — free, once per order, if the size you need is in stock. We collect the original parcel and deliver the new one.
- **Colour or style exchange** — treated as a return plus a new order; any price difference is settled before dispatch.

Message us on WhatsApp with your order number and a photo of the item. We reply within one working day and arrange the pickup.

## Refund

Once we receive and check the returned piece **inside Dhaka**, refunds are processed within **3–5 working days**; outside Dhaka allow **5–7 working days** from the day we receive it.

Refunds go back through the method you paid with:

- **Cash on Delivery** — bKash, Nagad or a bank transfer, whichever you prefer. We will ask for the number or account details.
- **bKash / Nagad / card / bank** — returned to the same account or card through our payment gateway.

Delivery charges are refunded only when the fault was ours (wrong item, damaged or defective piece).

## What cannot be returned

- Washed, worn or altered pieces, or items without their tags
- Cosmetics, fragrance and pierced jewellery, once the seal is broken — for hygiene reasons
- Items bought on final sale, marked "non-returnable" on the product page

## Damaged, defective or wrong item

Contact us within **24 hours** of delivery with photographs of the item and the packaging. We will send a replacement at our cost, or refund you in full including the delivery charge — your choice.

## Cancelling an order

You can cancel any order that has not been dispatched. Call or message us with the order number; if it has already left the studio, please use the return process above.`,
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    excerpt: "What we collect, why we collect it, and what we never do with it.",
    metaTitle: "Privacy Policy — SNIGDHO FASHION",
    metaDescription: "How SNIGDHO FASHION collects, uses and protects your personal information.",
    content: `## What we collect

- **To deliver an order:** your name, phone number, email address and delivery address.
- **To run your account:** your email, a securely hashed password, your saved addresses and order history.
- **To improve the shop:** which pages and products are viewed, collected in aggregate. We do not build an advertising profile of you.

We never store card, bKash or Nagad credentials. When online payment goes live, those details are entered only on our payment gateway's own secure page.

## Why we use it

- To process, pack and deliver your order, and to tell you where it is
- To answer your questions on WhatsApp, email or the contact form
- To prevent fraud and abuse, and to keep our records for tax and accounting
- To send you an order update — and, only if you subscribed, occasional news about new collections

## Who we share it with

- **Courier partners**, the minimum needed to deliver a parcel: name, address, phone.
- **Our payment gateway**, only the amount and reference needed to take a payment.
- **Service providers** that host the site and the database, under confidentiality obligations.

We do **not** sell, rent or trade your personal information to anyone, ever.

## Cookies

We use a small number of cookies: one to keep your bag and session, and (if enabled) analytics cookies that tell us which pages are useful. You can clear them from your browser at any time; the bag and sign-in will simply restart.

## How long we keep it

Order records are kept for as long as accounting rules require. Account details stay until you ask us to delete them. Marketing subscriptions stop the moment you unsubscribe.

## Your rights

You can ask us to show you what we hold about you, correct it, or delete it. Write to us from the email address on your account and we will respond within 30 days. If you believe your data has been misused, you may also complain to the relevant authority in Bangladesh.

## Security

Passwords are hashed, the site runs over HTTPS, and access to customer records is limited to staff who need it. No system is perfect, but we take this seriously and will tell you promptly if a breach ever affects your data.

## Changes

If this policy changes in a way that matters, we will note the new date at the bottom of this page and, for significant changes, email registered customers.`,
  },
  {
    slug: "terms-conditions",
    title: "Terms & Conditions",
    excerpt: "The rules that apply when you shop with SNIGDHO FASHION.",
    metaTitle: "Terms & Conditions — SNIGDHO FASHION",
    metaDescription: "The terms of sale, pricing, delivery and use of the SNIGDHO FASHION website.",
    content: `## About these terms

These terms apply to every order placed on this website and to your use of it. By placing an order you accept them. If you do not agree, please do not order.

## Your account

You are responsible for keeping your password private and for the accuracy of the details on your account. Orders placed from your account are treated as placed by you. Tell us immediately if you think someone else has access.

## Products, colours and sizes

We photograph every piece in natural light, but a screen is not a fabric: **shade and texture can vary slightly** between the photo and the garment. Sizes follow the measurement chart on each product page. Minor variation in hand-finished pieces is normal and is not a defect.

## Prices

All prices are in **Bangladeshi Taka (৳)** and include applicable taxes. We may change prices, run discounts or withdraw a product at any time — but never after you have placed an order at the price you saw. If a price is listed in error by an obvious mistake, we may cancel the order and refund you in full.

## Orders and acceptance

An order is accepted when we confirm it — the confirmation screen, the email or the message we send. We may decline or cancel an order if the item turns out to be out of stock, if the address is not deliverable, if payment fails, or if we suspect fraud. In that case any money already paid is refunded in full.

## Payment

Cash on Delivery is available on every order. Online payment through bKash, Nagad, card and bank is offered through a licensed payment gateway. The gateway's own terms also apply to that transaction.

## Delivery

Delivery timelines and charges are set out in our **Shipping Policy**. Risk in the goods passes to you on delivery. Please check the parcel in front of the rider where you can.

## Returns

Exchanges and refunds are governed by our **Return & Refund Policy**.

## Acceptable use

Do not attempt to break, overload or gain unauthorised access to this site, scrape it at scale, or use it to send unlawful or misleading content. We may suspend an account that does.

## Our content

The name, logo, photography and written copy on this site belong to SNIGDHO FASHION. You may share links and images for personal, non-commercial purposes; anything else needs our written permission.

## Liability

We are responsible for delivering goods that match their description. We are not liable for indirect losses, or for delays caused by events outside our control — weather, strikes, courier failures or a national holiday.

## Governing law

These terms are governed by the laws of the People's Republic of Bangladesh, and any dispute will be handled by the courts of Dhaka.

## Contact

Questions about these terms: message us on WhatsApp or use the contact form. We reply within one working day.`,
  },
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI missing");
  await mongoose.connect(uri);
  const coll = mongoose.connection.db!.collection("pages");

  for (const page of PAGES) {
    const result = await coll.updateOne(
      { slug: page.slug },
      {
        $set: { ...page, isPublished: true, order: page.slug === "shipping-policy" ? 1 : page.slug === "return-refund-policy" ? 2 : page.slug === "privacy-policy" ? 3 : 4, updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() },
      },
      { upsert: true },
    );
    console.log(`${result.upsertedCount ? "＋" : "✓"} ${page.slug} (${page.content.length} chars)`);
  }

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
