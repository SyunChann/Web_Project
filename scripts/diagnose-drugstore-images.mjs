import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const targetUrl="https://syun-archive.vercel.app/japan-drugstore";
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const html=await fetch(targetUrl,{signal:AbortSignal.timeout(20000),cache:"no-store"});
const body=await html.text();
console.log("LIVE_HTML",JSON.stringify({status:html.status,url:html.url,cache:html.headers.get("x-vercel-cache"),age:html.headers.get("age"),csp:html.headers.get("content-security-policy"),imageTags:(body.match(/<img\b[^>]*data-drugstore-image[^>]*>/g)||[]),hasProduct:body.includes("data-drugstore-product"),hasImageComponent:body.includes("DrugstoreProductImage")}));
for(const src of [
"https://shop.tsuruha.co.jp/media/catalog/product/1/0/10000500_1.jpg",
"https://shop.tsuruha.co.jp/media/catalog/product/10005327.gif",
"https://shop.tsuruha.co.jp/media/catalog/product/10087138.jpg"]){
  const response=await fetch(src,{signal:AbortSignal.timeout(15000)});
  const bytes=await response.arrayBuffer();
  console.log("ORIGINAL_IMAGE",JSON.stringify({src,status:response.status,url:response.url,type:response.headers.get("content-type"),bytes:bytes.byteLength,corp:response.headers.get("cross-origin-resource-policy")}));
  await pause(2100);
}
const chromePath=["/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium"].find(existsSync);
if(!chromePath)throw Error("Chrome missing");
const profile=mkdtempSync(join(tmpdir(),"drugstore-live-"));
const chrome=spawn(chromePath,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-address=127.0.0.1","--remote-debugging-port=9435","--remote-allow-origins=*","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
let socket;
try {
  let target;
  for(let i=0;i<80&&!target;i++){try{target=(await(await fetch("http://127.0.0.1:9435/json/list")).json()).find(t=>t.type==="page");}catch{}if(!target)await pause(150);}
  if(!target)throw Error("Chrome did not start");
  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});});
  let id=0;const pending=new Map(),responses=[],failures=[],errors=[];
  socket.addEventListener("message",event=>{
    const d=JSON.parse(event.data);
    if(d.id){const req=pending.get(d.id);if(!req)return;pending.delete(d.id);clearTimeout(req.timer);if(d.error)req.reject(Error(d.error.message));else req.resolve(d.result);return;}
    if(d.method==="Network.responseReceived"&&d.params.response.url.includes("tsuruha.co.jp"))responses.push({id:d.params.requestId,url:d.params.response.url,status:d.params.response.status,type:d.params.response.mimeType,headers:d.params.response.headers});
    if(d.method==="Network.loadingFailed")failures.push(d.params);
    if(d.method==="Runtime.consoleAPICalled"&&d.params.type==="error")errors.push(d.params.args.map(a=>a.value||a.description).join(" ").slice(0,300));
    if(d.method==="Runtime.exceptionThrown")errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);
  });
  function send(method,params={}){return new Promise((resolve,reject)=>{const key=++id,timer=setTimeout(()=>{pending.delete(key);reject(Error(method+" timeout"));},20000);pending.set(key,{resolve,reject,timer});socket.send(JSON.stringify({id:key,method,params}));});}
  async function evaluate(expression){const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
  await send("Page.enable");await send("Runtime.enable");await send("Network.enable");await send("Network.setCacheDisabled",{cacheDisabled:true});
  await send("Page.navigate",{url:targetUrl});
  await pause(10000);
  await evaluate('document.querySelectorAll("main img").forEach(img=>img.loading="eager")');
  await pause(12000);
  console.log("LIVE_BROWSER",JSON.stringify(await evaluate('({url:location.href,title:document.title,h1:document.querySelector("main h1")?.textContent,products:document.querySelectorAll("[data-drugstore-product]").length,images:Array.from(document.querySelectorAll("main img"),img=>({src:img.src,complete:img.complete,width:img.naturalWidth,height:img.naturalHeight,display:getComputedStyle(img).display,box:JSON.stringify(img.getBoundingClientRect())})),text:document.querySelector("main")?.textContent.slice(0,150)})')));
  console.log("LIVE_NETWORK",JSON.stringify({responses,failures,errors}));
  for(const width of [375,1280]){
    await send("Emulation.setDeviceMetricsOverride",{width,height:812,deviceScaleFactor:1,mobile:width===375});
    for(const dark of [false,true]){
      await send("Page.navigate",{url:targetUrl+"?image-check="+width+"-"+dark});
      await pause(7000);
      await evaluate('document.documentElement.classList.toggle("dark",'+dark+');document.querySelector("img[data-drugstore-image]")?.scrollIntoView({block:"center"})');
      await pause(7000);
      console.log("LIVE_VIEWPORT",JSON.stringify({width,dark,state:await evaluate('({scrollY,overflow:document.documentElement.scrollWidth>innerWidth,images:Array.from(document.querySelectorAll("img[data-drugstore-image]")).slice(0,3).map(img=>{const s=getComputedStyle(img);return {src:img.src,complete:img.complete,naturalWidth:img.naturalWidth,opacity:s.opacity,visibility:s.visibility,display:s.display,filter:s.filter,bounds:JSON.stringify(img.getBoundingClientRect()),parents:Array.from((function*(n){while(n){yield n;n=n.parentElement}})(img.parentElement)).slice(0,6).map(n=>({tag:n.tagName,display:getComputedStyle(n).display,visibility:getComputedStyle(n).visibility,opacity:getComputedStyle(n).opacity}))}})})')}));
    }
  }

} finally {socket?.close();chrome.kill("SIGTERM");await pause(500);rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
