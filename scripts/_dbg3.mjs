import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
p.on("pageerror",e=>console.log("PAGEERROR:",String(e).slice(0,300)));
await p.goto("http://localhost:3000/shop",{waitUntil:"load"}); await p.waitForTimeout(1200);
await p.locator("aside button[aria-label='Brown']").first().click(); await p.waitForTimeout(1500);
console.log(JSON.stringify(await p.evaluate(()=>{
  const g=document.querySelector(".catalogue-collapse");
  const cards=[...document.querySelectorAll(".catalogue-collapse .card-anim")];
  return {gridRect:g?.getBoundingClientRect().top, cards:cards.map(c=>({cls:c.className, op:getComputedStyle(c).opacity, revealed:c.classList.contains("is-revealed"), delay:c.style.getPropertyValue("--reveal-delay"), top:Math.round(c.getBoundingClientRect().top)}))};
}),null,1).slice(0,1200));
await b.close();
