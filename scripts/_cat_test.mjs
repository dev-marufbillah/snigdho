import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
const errs=[]; p.on("pageerror",e=>errs.push(String(e).slice(0,120)));
await p.goto("http://localhost:3000/categories/boots",{waitUntil:"load"}); await p.waitForTimeout(1500);
await p.evaluate(()=>window.scrollTo(0,900)); await p.waitForTimeout(400);
console.log("cat start", JSON.stringify(await p.evaluate(()=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(".catalogue-collapse .card-anim").length,url:location.search}))));
const sw = p.locator("aside[aria-label='Product filters'] button[aria-label]").last();
if (await sw.count()) { await sw.click(); await p.waitForTimeout(1600); }
console.log("cat colour", JSON.stringify(await p.evaluate(()=>({y:Math.round(window.scrollY),cards:document.querySelectorAll(".catalogue-collapse .card-anim").length,url:location.search}))));
await p.screenshot({path:"/home/user/shots/F6-category.png"});
console.log("errors", JSON.stringify(errs));
await b.close();
