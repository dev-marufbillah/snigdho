/**
 * Links the new accessory / cosmetics categories into the live nav dropdowns.
 *   npx tsx scripts/_linknav.ts
 *
 * The storefront mega menu shows a category only when the nav item points at it (or at one of
 * its children), so new categories are invisible until they are referenced here.
 */
import { config } from "dotenv";
import mongoose from "mongoose";

config({ path: ".env.local" });
config();

const EXTRA: Record<string, { label: string; url: string }[]> = {
  "/men": [
    { label: "Accessories", url: "/categories/accessories" },
    { label: "Watches", url: "/categories/mens-watches" },
  ],
  "/women": [
    { label: "Accessories", url: "/categories/accessories" },
    { label: "Watches", url: "/categories/womens-watches" },
    { label: "Sunglasses", url: "/categories/womens-sunglasses" },
    { label: "Cosmetics", url: "/categories/womens-cosmetics" },
  ],
  "/shop": [
    { label: "Accessories", url: "/categories/accessories" },
    { label: "Cosmetics", url: "/categories/womens-cosmetics" },
  ],
};

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI missing");
  await mongoose.connect(uri);
  const coll = mongoose.connection.db!.collection("navitems");

  for (const [url, links] of Object.entries(EXTRA)) {
    const item = await coll.findOne({ url });
    if (!item) {
      console.warn(`! nav item ${url} not found`);
      continue;
    }
    const children: { label: string; url: string }[] = item.children ?? [];
    let added = 0;
    for (const link of links) {
      if (children.some((child) => child.url === link.url)) continue;
      // Keep the "All of …" entry first and the rest in the order given here.
      children.push(link);
      added += 1;
    }
    await coll.updateOne({ _id: item._id }, { $set: { children } });
    console.log(`✔ ${url}: +${added} links (now ${children.length})`);
  }

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
