import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const SEL=".catalogue-collapse .card-anim";
const read=(pg)=>pg.evaluate((sel)=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(sel).length,vis:[...document.querySelectorAll(sel)].slice(0,3).map(e=>getComputedStyle(e).opacity),url:location.search,count:document.querySelector("[class*='catalogue']")?null:null}),SEL);
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
// ── desktop ──
const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
await p.goto("http://localhost:3000/shop",{waitUntil:"load"}); await p.waitForTimeout(1200);
await p.evaluate(()=>window.scrollTo(0,900)); await p.waitForTimeout(600);
console.log("start ", JSON.stringify(await read(p)));
// colour swatch that keeps results (Brown)
await p.locator("aside button[aria-label='Brown']").first().click();
await p.waitForTimeout(450); console.log("brown@450", JSON.stringify(await read(p)));
await p.waitForTimeout(1100); console.log("brown@1550", JSON.stringify(await read(p)), "toolbar:", await p.locator("p", {hasText:/product/}).first().innerText());
// sort change
await p.selectOption("select[aria-label='Sort products']","price_asc"); await p.waitForTimeout(1600);
console.log("sorted", JSON.stringify(await read(p)));
// uncheck colour
await p.locator("aside button[aria-label='Brown']").first().click(); await p.waitForTimeout(1500);
console.log("unset ", JSON.stringify(await read(p)));
await p.screenshot({path:"/home/user/shots/F2-desktop.png"});
// page 2 (if any)
const next=p.locator("nav[aria-label='Pagination'] button[aria-label='Next page']");
if (await next.count()){ await next.click(); await p.waitForTimeout(1800); console.log("page2 ", JSON.stringify(await read(p))); }
// ── mobile ──
const m=await (await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})).newPage();
await m.goto("http://localhost:3000/shop",{waitUntil:"load"}); await m.waitForTimeout(1200);
await m.evaluate(()=>window.scrollTo(0,700)); await m.waitForTimeout(600);
const y0=await m.evaluate(()=>window.scrollY);
await m.locator("button", {hasText:/FILTERS|Filters/}).first().click(); await m.waitForTimeout(700);
await m.screenshot({path:"/home/user/shots/F3-mobile-sheet.png"});
const sheet=m.getByRole("dialog", {name:"Filters"});
const sheetOpen=await sheet.evaluate(el=>el.parentElement.getAttribute("aria-hidden")==="false");
const sw=sheet.locator("button[aria-label='Brown']").first();
await sw.click(); await m.waitForTimeout(1800);
const after=await m.evaluate((sel)=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(sel).length,bodyOverflow:document.body.style.overflow,url:location.search}),SEL);
const sheetStillOpen=await sheet.evaluate(el=>el.parentElement.getAttribute("aria-hidden"));
await m.screenshot({path:"/home/user/shots/F4-mobile-after.png"});
console.log("mobile", JSON.stringify({y0,sheetOpen,after,sheetAria:sheetStillOpen}));
console.log("mobile overflow", JSON.stringify(await m.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}))));
await b.close();
