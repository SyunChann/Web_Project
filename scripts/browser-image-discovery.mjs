import {spawn} from "node:child_process";
import fs from "node:fs";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
const queries=JSON.parse(fs.readFileSync("data/library-image-queries.json","utf8"));
const profile=mkdtempSync(join(tmpdir(),"image-search-"));
const chrome=spawn("/usr/bin/google-chrome",["--headless=new","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-port=9434","--remote-debugging-address=127.0.0.1","--remote-allow-origins=*","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
let ws,seq=0;const pending=new Map();
try{
 let target;for(let i=0;i<400;i++){try{target=(await(await fetch("http://127.0.0.1:9434/json/list")).json()).find(x=>x.type==="page");if(target)break;}catch{}await pause(100);}
 if(!target)throw Error("Chrome did not start");
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener("open",r,{once:true});ws.addEventListener("error",j,{once:true});});
 ws.addEventListener("message",event=>{const m=JSON.parse(event.data),p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);if(m.error)p.reject(Error(m.error.message));else p.resolve(m.result);}});
 function send(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout"));},15000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});}
 async function evaluate(expression){return(await send("Runtime.evaluate",{expression,returnByValue:true})).result.value;}
 await send("Page.enable");
 let googleBlocked=false;
 for(const item of queries){
  if(googleBlocked)break;
  try{
   await send("Page.navigate",{url:"https://www.google.com/search?udm=2&q="+encodeURIComponent(item.title+" official image")});
   await pause(2200);
   const state=await evaluate('({title:document.title,url:location.href,text:document.body.innerText.slice(0,1400),images:Array.from(document.images).map(i=>({src:i.currentSrc||i.src,alt:i.alt,w:i.naturalWidth,h:i.naturalHeight})).filter(i=>i.src.startsWith("http")).slice(0,20),links:Array.from(document.querySelectorAll("a[href]")).map(a=>a.href).filter(h=>h.includes("imgurl")).slice(0,20),scripts:Array.from(document.scripts).map(s=>s.textContent).join("\\n").match(/https?:[^\\s"<>]+/g)?.filter(u=>/\\.(jpg|png|webp|jpeg)/i.test(u)).slice(0,20)})');
   console.log("GOOGLE_BROWSER "+JSON.stringify({id:item.id,...state}));
   if(/unusual traffic|not a robot|자동화된|로봇이 아닙|recaptcha/i.test(state.text+" "+state.url)){googleBlocked=true;console.log("Google requires verification; stopping Google browsing without attempting to bypass it.");}
  }catch(error){console.log("GOOGLE_BROWSER "+JSON.stringify({id:item.id,error:error.message}));}
 }
}finally{ws?.close();chrome.kill("SIGTERM");await pause(500);rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
