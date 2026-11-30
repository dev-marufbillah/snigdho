const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ executablePath: "/home/user/.cache/ms-playwright/chromium-1194/chrome-linux/chrome", args: ["--no-sandbox"] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const out = {};
  for (const slug of ["camel-wool-overcoat", "ribbed-wool-beanie", "shop"]) {
    await p.goto(`http://localhost:3000/${slug === "shop" ? "shop" : "product/" + slug}`, { waitUntil: "load" });
    await p.waitForTimeout(900);
  }
  await p.goto("http://localhost:3000/product/ribbed-wool-beanie", { waitUntil: "load" });
  await p.waitForTimeout(1200);
  out.rail = await p.evaluate(() => {
    const h = [...document.querySelectorAll("h2")].find((e) => e.textContent.includes("Recently viewed"));
    if (!h) return null;
    const s = h.closest("section");
    return [...s.querySelectorAll('a[href^="/product/"]')].map((a) => a.getAttribute("href"));
  });
  out.storedOrder = await p.evaluate(() => JSON.parse(localStorage.getItem("snigdho:recently-viewed") || "[]").map((x) => x.slug));
  out.overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  // checkout a11y: labels + aria wiring
  await p.goto("http://localhost:3000/checkout", { waitUntil: "load" });
  await p.waitForTimeout(900);
  out.checkout = await p.evaluate(() => {
    const inputs = [...document.querySelectorAll("form input[id], form select[id], form textarea[id]")];
    return {
      fields: inputs.length,
      unlabelled: inputs.filter((i) => !document.querySelector(`label[for="${i.id}"]`)).map((i) => i.id),
      withDescribedBy: inputs.filter((i) => i.getAttribute("aria-describedby")).length,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  console.log(JSON.stringify(out, null, 2));
  await b.close();
})();
