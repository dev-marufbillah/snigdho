import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const SEL=".catalogue-collapse .card-anim";
const read=(pg)=>pg.evaluate((sel)=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(sel).length,url:location.search}),SEL);
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
await p.goto("http://localhost:3000/shop",{waitUntil:"load"}); await p.waitForTimeout(1200);
await p.evaluate(()=>window.scrollTo(0,950)); await p.waitForTimeout(400);
console.log("start ", JSON.stringify(await read(p)));
await p.locator("aside button[aria-label='Brown']").first().click(); await p.waitForTimeout(1400);
console.log("brown ", JSON.stringify(await read(p)));
await p.locator("aside button[aria-label='Brown']").first().click(); await p.waitForTimeout(1400);
console.log("unset ", JSON.stringify(await read(p)));
await p.locator("aside button", {hasText:/^M$/}).first().click(); await p.waitForTimeout(1400);
console.log("sizeM ", JSON.stringify(await read(p)));
await p.locator("aside button", {hasText:/^M$/}).first().click(); await p.waitForTimeout(1400);
// price
await p.evaluate(()=>{const i=document.querySelectorAll("aside input[type=number]")[0]; i.value="2000"; i.dispatchEvent(new Event("blur",{bubbles:true}));});
await p.waitForTimeout(1500);
console.log("min2000", JSON.stringify(await read(p)));
await p.locator("button", {hasText:/Clear filters/}).first().click(); await p.waitForTimeout(1500);
console.log("cleared", JSON.stringify(await read(p)));
// paging: scroll to bottom then page 2
await p.evaluate(()=>window.scrollTo(0,document.body.scrollHeight)); await p.waitForTimeout(400);
const beforePage=await p.evaluate(()=>Math.round(window.scrollY));
await p.locator("nav[aria-label='Pagination'] button[aria-label='Next page']").click(); await p.waitForTimeout(1800);
const afterPage=await read(p);
const gridTop=await p.evaluate(()=>Math.round(document.querySelector(".catalogue-collapse").getBoundingClientRect().top+window.scrollY));
console.log("paging", JSON.stringify({beforePage,afterPage,gridTopDoc:gridTop}));
await p.screenshot({path:"/home/user/shots/F5-page2.png"});
// broken URL copy sim: reload with filters gives same results
await p.goto("http://localhost:3000/shop?colors=Brown&sort=price_asc",{waitUntil:"load"}); await p.waitForTimeout(1200);
console.log("directurl", JSON.stringify(await read(p)));
await b.close();
