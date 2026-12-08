import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
for (const slug of ["boots","shirts","cosmetics"]) {
  await p.goto(`http://localhost:3000/categories/${slug}`,{waitUntil:"load"}); await p.waitForTimeout(1300);
  await p.evaluate(()=>window.scrollTo(0,500)); await p.waitForTimeout(400);
  const y0=await p.evaluate(()=>Math.round(window.scrollY));
  const btn=p.locator("aside[aria-label='Product filters'] button", {hasText:/^\d\d$/}).first();
  let clicked=false;
  if (await btn.count()) { await btn.click(); clicked=true; await p.waitForTimeout(1500); }
  console.log(slug, JSON.stringify({y0,clicked,after:await p.evaluate(()=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(".catalogue-collapse .card-anim").length,url:location.search}))}));
}
await p.screenshot({path:"/home/user/shots/F-final-category.png"});
await b.close();
