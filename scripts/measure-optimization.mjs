import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const chromePath=["/usr/bin/google-chrome","/usr/bin/google-chrome-stable","/usr/bin/chromium"].find(existsSync);
assert.ok(chromePath,"Chrome is required for the UI regression check");
const profile=mkdtempSync(join(tmpdir(),"archive-ui-"));
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--port","4300","--hostname","127.0.0.1"],{stdio:["ignore","pipe","pipe"]});
let serverLog="";server.stdout.on("data",d=>serverLog+=d);server.stderr.on("data",d=>serverLog+=d);
const chrome=spawn(chromePath,["--headless=new","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-address=127.0.0.1","--remote-debugging-port=9433","--remote-allow-origins=*","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(check,timeout=30000){
  const start=Date.now();while(Date.now()-start<timeout){try{const value=await check();if(value)return value;}catch{}await pause(150);}
  throw Error("Browser check timed out");
}
let socket;
try {
  await until(async()=>{if(server.exitCode!==null)throw Error(serverLog);return (await fetch("http://127.0.0.1:4300/lck-analysis")).ok;},45000);
  const target=await until(async()=>(await(await fetch("http://127.0.0.1:9433/json/list")).json()).find(t=>t.type==="page"));
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});});
  let sequence=0;const pending=new Map();
  socket.addEventListener("message",event=>{const data=JSON.parse(event.data);if(!data.id)return;const request=pending.get(data.id);if(!request)return;pending.delete(data.id);clearTimeout(request.timer);if(data.error)request.reject(Error(data.error.message));else request.resolve(data.result);});
  function send(method,params={}){
    return new Promise((resolve,reject)=>{const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(Error("CDP timeout: "+method));},15000);pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}));});
  }
  async function evaluate(expression){const result=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));return result.result.value;}

  await send("Page.enable");await send("Runtime.enable");await send("Network.enable");
  await send("Network.setCacheDisabled",{cacheDisabled:true});
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  const {createRequire}=await import("node:module");
  const require=createRequire(join(process.cwd(),"package.json"));
  const {createClient}=require("@supabase/supabase-js");
  const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const report={variant:process.env.PERF_VARIANT||"before",commit:process.env.PERF_COMMIT,pages:[],neighbors:[]};
  const targets=[{table:"reviews",path:"/reviews",module:"reviews",constant:"reviewSelect"},{table:"merchandise_reviews",path:"/merchandise",module:"merchandise",constant:"merchandiseReviewSelect"},{table:"restaurant_reviews",path:"/restaurants",module:"restaurants",constant:"restaurantsReviewSelect"},{table:"watchlist_items",path:"/watchlist",module:"watchlist",constant:"watchItemSelect"}];
  const routes=[{label:"home",path:"/"},{label:"reviews-list",path:"/reviews"},{label:"travel-list",path:"/travel/items"}];
  for(const target of targets){
    const {data:ids,error}=await db.from(target.table).select(target.table==="restaurant_reviews"?"id,scope":"id").order("created_at",{ascending:false}).order("id");
    if(error||!ids?.length)throw Error("Benchmark content unavailable: "+target.table);
    const anchor=(ids.filter(x=>!x.id.startsWith("demo-"))[Math.floor(ids.filter(x=>!x.id.startsWith("demo-")).length/2)]||ids[0]);
    const id=anchor.id;
    if(target.table==="reviews")routes.push({label:"review-detail",path:target.path+"/"+encodeURIComponent(id)});
    const source=readFileSync("src/data/"+target.module+".ts","utf8");
    const fields=source.match(new RegExp("const "+target.constant+'\\s*=\\s*"([^"]+)"'))?.[1];
    if(!fields)throw Error("Benchmark projection missing");
    const samples=[];
    for(let trial=0;trial<3;trial++){
      const start=performance.now();
      let oldRequest=db.from(target.table).select(fields).order("created_at",{ascending:false});
      if(target.table==="restaurant_reviews")oldRequest=anchor.scope==="overseas"?oldRequest.eq("scope","overseas"):oldRequest.or("scope.eq.domestic,scope.is.null");
      const result=report.variant==="before"
        ? await oldRequest
        : await db.rpc("archive_neighbors_v1",{p_section:target.module,p_id:id});
      if(result.error)throw Error("Benchmark read failed: "+target.table+" "+result.error.code);
      const value=result.data;
      samples.push({ms:performance.now()-start,rows:Array.isArray(value)?value.length:[value?.previous,value?.next].filter(Boolean).length,bytes:Buffer.byteLength(JSON.stringify(value))});
    }
    report.neighbors.push({section:target.module,samples});
  }
  const requests=new Map();let navigations=0;
  socket.addEventListener("message",event=>{
    const data=JSON.parse(event.data);
    if(data.method==="Page.frameNavigated"&&!data.params.frame.parentId)navigations++;
    if(data.method==="Network.requestWillBeSent")requests.set(data.params.requestId,{url:data.params.request.url,type:data.params.type,bytes:0});
    if(data.method==="Network.loadingFinished"&&requests.has(data.params.requestId))requests.get(data.params.requestId).bytes=data.params.encodedDataLength;
  });
  for(const route of routes){
    const samples=[];
    for(let trial=0;trial<6;trial++){
      requests.clear();const prior=navigations;
      await send("Page.navigate",{url:"http://127.0.0.1:4300"+route.path});
      await until(()=>navigations>prior,30000);
      await until(()=>evaluate('document.readyState==="complete" && performance.getEntriesByType("navigation")[0]?.loadEventEnd>0'),45000);
      await pause(1200);
      const timing=await evaluate('(()=>{const n=performance.getEntriesByType("navigation")[0];return {ttfb:n.responseStart,fcp:performance.getEntriesByName("first-contentful-paint")[0]?.startTime??null,load:n.loadEventEnd}})()');
      const all=[...requests.values()],scripts=all.filter(x=>x.type==="Script");
      samples.push({...timing,jsBytes:scripts.reduce((n,x)=>n+x.bytes,0),scriptRequests:scripts.length,googleRequests:all.filter(x=>/^https?:\/\/[^/]*(googleapis\.com|googleusercontent\.com|ggpht\.com)\//.test(x.url)).length,requests:all.length});
    }
    report.pages.push({...route,samples});
  }
  const {execFileSync}=await import("node:child_process");
  report.operationCounts=JSON.parse(execFileSync(process.execPath,[process.env.PERF_MODEL_SCRIPT||"scripts/measure-operation-counts.mjs"],{encoding:"utf8"}).trim());
  console.log("OPTIMIZATION_REPORT "+JSON.stringify(report));
  await import("node:fs").then(fs=>fs.writeFileSync("optimization-"+report.variant+".json",JSON.stringify(report,null,2)));
} catch(error) {throw Error(String(error).replace(/([?&](?:key|authkey|apikey|token)=)[^&\s]+/gi,"$1[redacted]"));}
finally {socket?.close();server.kill("SIGTERM");chrome.kill("SIGTERM");await pause(500);rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
