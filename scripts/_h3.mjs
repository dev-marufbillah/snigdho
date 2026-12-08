import { chromium } from "playwright";
const BASE="http://localhost:3000"; const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1440,height:950}})).newPage();
await p.goto(BASE+"/shop",{waitUntil:"load"}); await p.waitForTimeout(1500);
const card = p.locator(".product-grid .card-anim").nth(2);
await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
const read = () => card.evaluate((el)=>{
  const img=el.querySelector("a img"), ph=el.querySelector(".card-photo"), cs=getComputedStyle(img), ps=getComputedStyle(ph), ac=getComputedStyle(el);
  return {hover:el.matches(":hover"), revealed:el.classList.contains("is-revealed"), imgScale:cs.scale, phTransform:ps.transform, cardTransform:ac.transform, cardOpacity:ac.opacity, delay:ac.getPropertyValue("--reveal-delay")};
});
console.log("before", JSON.stringify(await read()));
const box = await card.locator("a").first().boundingBox();
await p.mouse.move(box.x+box.width/2, box.y+box.height/2); await p.waitForTimeout(1300);
console.log("hover ", JSON.stringify(await read()));
const delays = await p.$$eval(".product-grid .card-anim", els=>els.slice(0,12).map(e=>getComputedStyle(e).transitionDelay+"|"+e.getBoundingClientRect().top.toFixed(0)));
console.log(delays.join("\n"));
await p.mouse.move(5,5); await p.waitForTimeout(300);
await b.close();
