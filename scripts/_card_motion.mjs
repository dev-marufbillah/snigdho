import { chromium } from "playwright";
const BASE="http://localhost:3000"; const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1440,height:950}})).newPage();
await p.goto(BASE+"/shop",{waitUntil:"load"});
await p.waitForTimeout(2500);
// scroll a product grid into view
await p.evaluate(()=>window.scrollTo({top:900,behavior:"instant"}));
await p.waitForTimeout(1600);
const delays = await p.evaluate(()=>[...document.querySelectorAll(".product-grid")].map(g=>[...g.children].map(c=>getComputedStyle(c).getPropertyValue("--reveal-delay").trim())));
console.log("card delays:", JSON.stringify(delays.slice(0,2)));
const st = await p.evaluate(()=>{
  const cards=[...document.querySelectorAll(".product-grid .card-reveal")].slice(0,8);
  return cards.map(c=>({op:getComputedStyle(c).opacity, tr:getComputedStyle(c).transform.slice(0,28), delay:getComputedStyle(c).transitionDelay}));
});
console.log("cards:", JSON.stringify(st));
await p.screenshot({path:"/home/user/shots/V67-cards-motion.png"});
// hover keeps the lift after landing
const first = p.locator(".product-grid .card-reveal").first();
await first.hover(); await p.waitForTimeout(700);
console.log("hover img transform:", await first.locator("a img").first().evaluate(el=>getComputedStyle(el).transform));
await b.close();
