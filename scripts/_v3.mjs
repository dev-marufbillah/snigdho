import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1440,height:950}})).newPage();
await p.goto("http://localhost:3000/shop",{waitUntil:"load"}); await p.waitForTimeout(2500);
const info = async (tag)=>console.log(tag, JSON.stringify(await p.evaluate(()=>{
  const sec = document.querySelector(".product-grid")?.closest("[data-reveal]");
  const card = document.querySelector(".product-grid .card-anim");
  return {secRevealed: sec?.classList.contains("is-revealed"), secOpacity: sec?getComputedStyle(sec).opacity:null, cardRevealed: card?.classList.contains("is-revealed"), cardOpacity: card?getComputedStyle(card).opacity:null, scrollY: window.scrollY};
})));
await info("a");
await p.locator(".product-grid .card-anim").first().scrollIntoViewIfNeeded();
await p.evaluate(()=>window.scrollBy(0,-160));
await p.waitForTimeout(200); await info("b"); await p.screenshot({path:"/home/user/shots/V71-wave-1.png"});
await p.waitForTimeout(400); await info("c"); await p.screenshot({path:"/home/user/shots/V71-wave-2.png"});
await p.waitForTimeout(1600); await info("d"); await p.screenshot({path:"/home/user/shots/V71-wave-3.png"});
await b.close();
