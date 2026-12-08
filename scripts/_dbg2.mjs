import { chromium } from "playwright";
const CHROME="/home/user/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome";
const b=await chromium.launch({executablePath:CHROME,args:["--no-sandbox"]});
const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
p.on("pageerror",e=>console.log("PAGEERROR:",String(e).slice(0,600)));
p.on("console",m=>{ if(m.type()==="error") console.log("CONSOLE-ERR:",m.text().slice(0,400)); });
await p.goto("http://localhost:3000/shop",{waitUntil:"load"}); await p.waitForTimeout(1200);
await p.locator("aside button[aria-label='Brown']").first().click(); await p.waitForTimeout(2500);
const dump = await p.evaluate(()=>{
  const main=document.querySelector("main")||document.body;
  const aside=document.querySelector("aside[aria-label='Product filters']");
  return {mainLen:main.innerHTML.length, mainHead:main.innerHTML.slice(0,700), hasAside:!!aside, asideParent: aside?aside.parentElement.className:null};
});
console.log(JSON.stringify(dump,null,1).slice(0,1800));
await b.close();
