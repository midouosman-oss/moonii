// Exercise the actual Expo static export, not Metro. No real user data.
import {createServer} from "node:http";
import {readFile,stat,mkdir} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
const root=resolve("dist"),out=resolve("qa-screenshots");
const types={".html":"text/html; charset=utf-8",".js":"application/javascript",".css":"text/css",".json":"application/json",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".svg":"image/svg+xml",".ttf":"font/ttf",".woff":"font/woff",".woff2":"font/woff2",".ico":"image/x-icon"};
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
  let file=resolve(root,"."+path);
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
  try{if(!(await stat(file)).isFile())file=resolve(root,"index.html");}
  catch{if(extname(path)){res.writeHead(404).end();return;}file=resolve(root,"index.html");}
  res.writeHead(200,{"content-type":types[extname(file)]||"application/octet-stream"});res.end(await readFile(file));
 }catch{res.writeHead(500).end();}
});
await mkdir(out,{recursive:true});
await new Promise(r=>server.listen(8082,"127.0.0.1",r));
const browser=await chromium.launch({headless:true});
const origin="http://127.0.0.1:8082";
const errors=[];
const date=new Date(),anchor=new Date(date);anchor.setDate(anchor.getDate()-11);
const key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
async function capture(page,route,locator,name){
 await page.goto(origin+route,{waitUntil:"domcontentloaded"});
 await locator().waitFor({state:"visible",timeout:30000});
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(800);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 assert.ok(overflow<=1,`${name}: horizontal overflow ${overflow}px`);
 await page.screenshot({path:resolve(out,name+".png"),animations:"disabled"});
 console.log("PRODUCTION QA:",name,"overflow",overflow);
}
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844}});
  const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));
  await capture(page,"/discover",()=>page.getByTestId("landing-wheel"),`discover-${width}`);
  await capture(page,"/onboarding",()=>page.getByPlaceholder("DD/MM/YYYY"),`onboarding-${width}`);
  await context.close();
  const signed=await browser.newContext({viewport:{width,height:844}});
  await signed.addInitScript(({anchor,today})=>{
    if(!localStorage.getItem("moonii:settings:local"))localStorage.setItem("moonii:settings:local",JSON.stringify({name:"Test",region:"",country:"",language:"en",lastPeriodStart:anchor,cycleLength:28,periodLength:5,notificationsEnabled:true}));
    if(!localStorage.getItem("moonii:logs:local"))localStorage.setItem("moonii:logs:local",JSON.stringify({[today]:{moods:["calm"],energy:3,sleep:"Good",movement:["Walk"],nourishment:["Wholesome"]}}));
  },{anchor:key(anchor),today:key(date)});
  const app=await signed.newPage();app.on("pageerror",e=>errors.push(e.message));
  const screens=[["/","home-wheel","home"],["/cycle","cycle-wheel","cycle"],["/pillars","pillar-tip-movement","pillars"],["/profile","profile-privacy","profile"],["/report","report-energy","report"]];
  for(const [route,id,name] of screens)await capture(app,route,()=>app.getByTestId(id),`${name}-${width}`);
  await capture(app,"/log",()=>app.getByTestId("edit-log-"+key(date)),`log-${width}`);
  await app.getByTestId("edit-log-"+key(date)).click();
  await app.getByTestId("daily-log-note").waitFor({state:"visible"});
  await app.screenshot({path:resolve(out,`log-sheet-${width}.png`),animations:"disabled"});
  await signed.close();
 }
 assert.deepEqual(errors,[]);
 console.log("PRODUCTION QA PASS: 16 screenshots, mobile and desktop, no page errors.");
}finally{await browser.close();await new Promise(r=>server.close(r));}
