import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const SEL=".catalogue-collapse .card-anim";
const read=(pg)=>pg.evaluate((sel)=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(sel).length,url:location.search,total:(document.querySelector("p")?.textContent||"").slice(0,20)}),SEL);
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
await p.goto("http://localhost:3000/shop",{waitUntil:"load"}); await p.waitForTimeout(1200);
await p.evaluate(()=>window.scrollTo(0,950)); await p.waitForTimeout(400);
// price via real typing
const minInput=p.locator("aside input[type=number]").first();
await minInput.click(); await minInput.fill("2000"); await p.keyboard.press("Tab"); await p.waitForTimeout(1500);
console.log("min2000", JSON.stringify(await read(p)));
const clear=p.locator("button", {hasText:/Clear filters/}).first();
if (await clear.count()) { await clear.click(); await p.waitForTimeout(1500); }
console.log("cleared", JSON.stringify(await read(p)));
// paging
await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await p.waitForTimeout(500);
const beforePage=await p.evaluate(()=>Math.round(window.scrollY));
await p.locator("nav[aria-label='Pagination'] button[aria-label='Next page']").click(); await p.waitForTimeout(2000);
const afterPage=await read(p);
const gridTop=await p.evaluate(()=>Math.round(document.querySelector(".catalogue-collapse").getBoundingClientRect().top+window.scrollY));
console.log("paging", JSON.stringify({beforePage,afterPage,gridTopDoc:gridTop}));
await p.screenshot({path:"/home/user/shots/F5-page2.png"});
await p.goto("http://localhost:3000/shop?colors=Brown&sort=price_asc",{waitUntil:"load"}); await p.waitForTimeout(1200);
console.log("directurl", JSON.stringify(await read(p)));
await b.close();
