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
const chrome=spawn(chromePath,["--enable-unsafe-swiftshader","--headless=new","--no-sandbox","--disable-dev-shm-usage","--remote-debugging-address=127.0.0.1","--remote-debugging-port=9433","--remote-allow-origins=*","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const sceneErrors=[];
let browserState;
async function until(check,timeout=30000,label="browser condition"){
  let lastError="";
  const start=Date.now();
  while(Date.now()-start<timeout){
    if(sceneErrors.length)throw Error(sceneErrors.join("\n"));
    try{const value=await check();if(value)return value;}catch(error){lastError=String(error.message??error).slice(0,300);}
    await pause(150);
  }
  let state;
  try{state=await browserState?.();}catch{}
  throw Error("Browser check timed out: "+label+" "+JSON.stringify({state,lastError}));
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
  browserState=()=>evaluate('({url:location.href,title:document.title,readyState:document.readyState,h1:document.querySelector("main h1")?.textContent,status:document.querySelector("main [role=status]")?.textContent?.slice(0,300),width:innerWidth})');
  async function recipeDetail(url, ready, label){
    for(let attempt=0;attempt<2;attempt++){
      const navigation=await send("Page.navigate",{url});
      if(navigation.errorText){
        if(attempt===0 && navigation.errorText==="net::ERR_ABORTED"){console.log("Retrying interrupted navigation:",label);continue;}
        throw Error(label+": "+navigation.errorText);
      }
      try{return await until(()=>evaluate(ready),30000,label);}
      catch(error){
        const state=await browserState();
        if(attempt===0 && state.url===url && state.status?.includes("레시피를 불러오지 못했습니다")){
          console.log("Retrying one failed recipe data read:",label);
          continue;
        }
        throw error;
      }
    }
  }

  const shaderErrors=[];
  socket.addEventListener("message",event=>{
    const data=JSON.parse(event.data);
    if(data.method==="Runtime.exceptionThrown"){
      const detail=data.params.exceptionDetails;
      if(detail.stackTrace?.callFrames?.some(f=>f.url.includes("/momochi/")))sceneErrors.push(detail.exception?.description||detail.text);
    }
    if(data.method==="Runtime.consoleAPICalled" && data.params.type==="error"){
      const message=data.params.args.map(a=>a.value).join(" ");
      if(/Shader Error|VALIDATE_STATUS|WebGLProgram/.test(message))shaderErrors.push(message.slice(0,1100));
    }
  });
  const optimizationRequests=[];
  socket.addEventListener("message",event=>{
    const data=JSON.parse(event.data);
    if(data.method==="Network.requestWillBeSent" && new URL(data.params.request.url).pathname==="/_next/image") {
      optimizationRequests.push(data.params.request.url);
    }
  });
  await send("Network.enable");
  await send("Page.enable");await send("Runtime.enable");

  await send("Page.navigate",{url:"http://127.0.0.1:4300/travel/items"});
  await until(()=>evaluate('document.querySelectorAll("[data-travel-period]").length>0 && document.readyState==="complete"'),30000,"travel date list");
  assert.equal(await evaluate('document.querySelectorAll(\'main [aria-label$=" 관리"]\').length'),0,"Guest sees travel management controls");
  const tripDates=await evaluate('Array.from(document.querySelectorAll("[data-travel-start]"),card=>card.getAttribute("data-travel-start"))');
  assert.ok(tripDates.length>0 && tripDates.length<=9);
  const knownDates=tripDates.filter(Boolean);
  assert.deepEqual(knownDates,[...knownDates].sort().reverse(),"Travel periods should sort by start date before pagination");
  assert.equal(tripDates.indexOf(""),-1===tripDates.indexOf("")?-1:knownDates.length,"Missing travel dates should follow dated trips");
  assert.equal(await evaluate('Array.from(document.querySelectorAll("[data-travel-period]")).every(item=>/여행일/.test(item.textContent))'),true);
  for(const width of [375,1280]){
    await send("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:width===375});
    for(const dark of [false,true]){
      await evaluate('document.documentElement.classList.toggle("dark",'+dark+')');await pause(100);
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,"Travel period cards overflow");
    }
  }
  assert.equal(await evaluate('Boolean(document.querySelector(\'a[href*="sort=created-desc"]\'))'),true,"Creation sort option missing");
  await send("Page.navigate",{url:"http://127.0.0.1:4300/travel/items?sort=created-desc"});
  await until(()=>evaluate('document.querySelector(\'input[name="sort"]\')?.value==="created-desc" && document.querySelectorAll("[data-travel-period]").length>0'));
  await evaluate('document.documentElement.classList.remove("dark")');
  console.log("Travel date checks passed: start-date order, visible periods, explicit creation sort, pagination bounds, mobile and dark theme.");

  await send("Page.navigate",{url:"http://127.0.0.1:4300/"});
  await until(()=>evaluate('Boolean(document.querySelector("[data-home-featured]") && document.querySelectorAll("[data-home-record]").length>0 && document.querySelector("[data-home-recipes]") && document.querySelector("[data-home-convenience]"))'),45000,"home magazine");
  assert.ok(await evaluate('document.querySelectorAll("[data-home-record]").length<=4'));
  assert.equal(await evaluate('document.querySelector("[data-home-featured]").getBoundingClientRect().top < document.querySelector("section[aria-label=\\"생활·여행 정보\\"]").getBoundingClientRect().top'),true,"Records should precede utilities");
  assert.equal(await evaluate('Boolean(document.querySelector("aside[aria-label=\\"광고\\"] a[rel~=\\"sponsored\\"]"))'),true,"Affiliate disclosure/link missing");
  for(const width of [375,820,1440]){
    await send("Emulation.setDeviceMetricsOverride",{width,height:960,deviceScaleFactor:1,mobile:width===375});
    for(const dark of [false,true]){
      await evaluate('document.documentElement.classList.toggle("dark",'+dark+')');
      await pause(120);
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,"Home magazine overflows "+width+" dark="+dark);
      assert.equal(await evaluate('Array.from(document.querySelectorAll("[data-home-artwork=\\"content\\"] img,[data-home-artwork=\\"drinks\\"] img")).every(img=>getComputedStyle(img).objectFit==="contain" && getComputedStyle(img).filter==="none")'),true,"Posters and bottles should remain uncropped");
    }
  }
  await evaluate('Array.from(document.querySelectorAll("[role=tab]")).find(tab=>tab.textContent==="요리").click()');
  await until(()=>evaluate('Array.from(document.querySelectorAll("[data-home-record]")).every(card=>card.querySelector("a").getAttribute("href").startsWith("/recipes/")) && document.querySelectorAll("[data-home-record]").length>0'));
  await evaluate('Array.from(document.querySelectorAll("[role=tab]")).find(tab=>tab.textContent==="전체").focus()');
  await send("Input.dispatchKeyEvent",{type:"keyDown",key:"End",code:"End"});
  await until(()=>evaluate('document.activeElement?.textContent==="요리" && document.activeElement?.getAttribute("aria-selected")==="true"'));
  const heroHref=await evaluate('document.querySelector("[data-home-featured] h2 a").getAttribute("href")');
  await evaluate('document.querySelector("[data-home-featured] img")?.dispatchEvent(new Event("error"))');
  await until(()=>evaluate('!document.querySelector("[data-home-featured] img")'));
  assert.equal(await evaluate('document.querySelector("[data-home-featured] h2 a").getAttribute("href")'),heroHref,"Image fallback lost the real record");
  await evaluate('document.documentElement.classList.remove("dark")');
  console.log("Home magazine checks passed: real records, featured fallback, category/keyboard tabs, recipe notes, weekly products, image ratios, responsive layouts and dark mode.");

  await send("Page.navigate",{url:"http://127.0.0.1:4300/recipes"});
  await until(()=>evaluate('document.querySelector("main h1")?.textContent==="요리 레시피" && document.querySelectorAll("#recipe-results > article").length>0 && document.readyState==="complete"'));
  assert.equal(await evaluate('Boolean(document.querySelector(\'#site-sidebar-links a[href="/recipes"]\'))'),true);
  assert.ok(await evaluate('document.querySelectorAll("#recipe-results > article").length<=12'));
  for(const width of [375,1280]){
    await send("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:width===375});
    await pause(200);
    assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,"Recipe cards overflow");
  }
  await send("Page.navigate",{url:"http://127.0.0.1:4300/recipes?page=2"});
  await until(()=>evaluate('location.search.includes("page=2") && document.querySelector(\'main nav[aria-label="페이지 이동"] a[aria-current="page"]\')?.textContent.trim()==="2"'));
  assert.ok(await evaluate('document.querySelectorAll("#recipe-results > article").length>0'));
  await send("Page.navigate",{url:"http://127.0.0.1:4300/recipes?category=sauce"});
  await until(()=>evaluate('location.search.includes("category=sauce") && document.querySelector("#recipe-results")?.textContent.includes("야키니쿠 타레")'));
  assert.equal(await evaluate('Array.from(document.querySelectorAll("#recipe-results > article")).every(card=>card.textContent.includes("소스·양념"))'),true);
  await send("Page.navigate",{url:"http://127.0.0.1:4300/recipes?q="+encodeURIComponent("모츠나베")});
  await until(()=>evaluate('document.querySelector("#recipe-results")?.textContent.includes("모츠나베") && document.querySelectorAll("#recipe-results > article").length===1'));
  const recipePath=await evaluate('new URL(document.querySelector("#recipe-results > article > a").href).pathname');
  await recipeDetail("http://127.0.0.1:4300"+recipePath,'document.querySelector("main h1")?.textContent==="모츠나베" && document.querySelector(\'input[type="checkbox"]\')',"motsunabe recipe detail");
  assert.equal(await evaluate('document.querySelectorAll("main ol > li").length'),8);
  assert.equal(await evaluate('Boolean(document.querySelector(\'main a[href$="/edit"]\'))'),false,"Anonymous user must not see edit controls");
  await evaluate('document.querySelector(\'main input[type="checkbox"]\').click()');
  assert.equal(await evaluate('document.querySelectorAll(\'main input[type="checkbox"]:checked\').length'),1);
  for(const width of [375,1280]){
    await send("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:width===375});
    for(const dark of [false,true]){
      await evaluate('document.documentElement.classList.toggle("dark",'+dark+')');
      await pause(200);
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,"Recipe detail overflows");
    }
  }
  await evaluate('document.documentElement.classList.remove("dark")');

  await send("Page.navigate",{url:"http://127.0.0.1:4300/recipes?q="+encodeURIComponent("꽃게해장국")});
  await until(()=>evaluate('Array.from(document.querySelectorAll("#recipe-results h2")).some(title=>title.textContent==="꽃게해장국")'));
  const flowerPath=await evaluate('new URL(Array.from(document.querySelectorAll("#recipe-results h2")).find(title=>title.textContent==="꽃게해장국").closest("a").href).pathname');
  await recipeDetail("http://127.0.0.1:4300"+flowerPath,'document.querySelector("main h1")?.textContent==="꽃게해장국" && document.querySelectorAll("main ol > li").length===9',"crab recipe detail");
  assert.ok(await evaluate('document.querySelectorAll("main ol > li")[4].textContent.includes("쌀뜨물")'));
  assert.ok(await evaluate('document.querySelectorAll("main ol > li")[5].textContent.includes("MSG")'));
  console.log("Recipe original-note checks passed: continuation notes stay in the correct step.");
  await send("Page.navigate",{url:"http://127.0.0.1:4300/recipes?q=no-recipe-zzzz"});
  await until(()=>evaluate('document.querySelector("main")?.textContent.includes("조건에 맞는 레시피가 없습니다")'));
  await send("Page.navigate",{url:"http://127.0.0.1:4300/recipes/new"});
  await until(()=>evaluate('location.pathname==="/login"'));
  assert.ok((await evaluate('location.search')).includes("recipes"));
  await send("Page.navigate",{url:"http://127.0.0.1:4300/recipes?q="+encodeURIComponent("감자탕")});
  await until(()=>evaluate('document.querySelectorAll("#recipe-results > article").length===1 && document.querySelector("#recipe-results h2")?.textContent==="대패 삼겹살 감자탕"'));
  assert.equal(await evaluate('Boolean(document.querySelector(\'main a[href="/recipes/70cd14ce-6c58-4f77-9955-426a15bc2053"]\'))'),false,"Deleted recipe remains linked");
  assert.equal(await evaluate('document.querySelectorAll(\'#recipe-results a[href$="/edit"], #recipe-results button\').length'),0,"Recipe list should only open details");
  await send("Page.navigate",{url:"http://127.0.0.1:4300/recipes/70cd14ce-6c58-4f77-9955-426a15bc2053"});
  await until(()=>evaluate('document.body.innerText.includes("404") && document.readyState==="complete"'));
  console.log("Recipe browser checks passed: seeded notes, filters, pagination, ingredient checks, steps, anonymous access, mobile and dark theme.");

  const sitemapResponse=await fetch("http://127.0.0.1:4300/sitemap.xml");
  assert.equal(sitemapResponse.status,200);
  const sitemapXml=await sitemapResponse.text();
  assert.ok(sitemapXml.includes(recipePath+"</loc>"),"Recipe detail missing from sitemap");
  assert.ok(sitemapXml.includes("/restaurants/items?scope=overseas</loc>"),"Overseas list missing from sitemap");
  assert.ok(!sitemapXml.includes("/recipes/70cd14ce-6c58-4f77-9955-426a15bc2053</loc>"),"Deleted recipe remains in sitemap");
  for(const [scope,canonical,title] of [
    ["","/restaurants/items","국내 맛집 기록"],
    ["?scope=overseas","/restaurants/items?scope=overseas","해외 맛집 기록"],
  ]){
    await send("Page.navigate",{url:"http://127.0.0.1:4300/restaurants/items"+scope});
    await until(()=>evaluate('document.readyState==="complete" && document.title.startsWith('+JSON.stringify(title)+') && new URL(document.querySelector(\'link[rel="canonical"]\').href).pathname+new URL(document.querySelector(\'link[rel="canonical"]\').href).search==='+JSON.stringify(canonical)),45000,"restaurant metadata "+(scope||"domestic"));
  }
  console.log("SEO browser checks passed: domestic/overseas canonical URLs, recipe sitemap inclusion and deleted recipe exclusion.");


  await send("Emulation.setDeviceMetricsOverride",{width:375,height:812,deviceScaleFactor:1,mobile:true});
  await send("Page.navigate",{url:"http://127.0.0.1:4300/lck-analysis"});
  await until(()=>evaluate('document.body.innerText.includes("상세 분석 열기") && document.readyState === "complete"'));
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"LCK summary overflows mobile");
  const titleText=await evaluate('document.body.innerText');
  assert.ok(titleText.includes("집계 경기")&&titleText.includes("전체 경기 밴픽 존재감 TOP 5"));
  assert.ok(/[가-힣]/.test(titleText.split("TOP 5")[1]),"Champion labels should be localized");
  const rawChunks=()=>{
    return evaluate('performance.getEntriesByType("resource").filter(e=>e.name.includes("/_next/static/")&&new URL(e.name).pathname.endsWith(".js")).map(e=>new URL(e.name).pathname)');
  };
  const hasRawGames=paths=>paths.some(path=>{
    const local=join(".next",path.replace("/_next/",""));
    return existsSync(local)&&(readFileSync(local,"utf8").match(/seriesId/g)||[]).length>20;
  });
  const initialChunks=await rawChunks();assert.equal(hasRawGames(initialChunks),false,"Raw match data was downloaded before opening analysis");
  await until(()=>evaluate('Array.from(document.querySelectorAll("button")).some(b=>b.textContent.includes("상세 분석 열기"))'));
  await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("상세 분석 열기")).click()');
  await until(()=>evaluate('document.body.innerText.includes("팀별 드래프트 성과")'),30000);
  assert.equal(hasRawGames(await rawChunks()),true,"Detailed analysis did not load the match data chunk");
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Detailed analysis overflows mobile");

  await send("Page.navigate",{url:"http://127.0.0.1:4300/japan-drugstore"});
  await until(()=>evaluate('document.querySelector("main h1")?.textContent==="일본 드럭스토어 가격" && document.querySelector("main")?.dataset.drugstoreState==="ready" && document.readyState==="complete"'),45000,"drugstore public price catalogue");
  const drugstoreRows=await evaluate('document.querySelectorAll("[data-drugstore-product]").length');
  assert.ok(drugstoreRows>0,"Drugstore active products must remain visible even without offers");
  const drugstoreImageSources=await evaluate('Array.from(document.querySelectorAll("img[data-drugstore-image]"),img=>({src:img.src,srcset:img.getAttribute("srcset"),referrerPolicy:img.referrerPolicy}))');
  assert.ok(drugstoreImageSources.length>0,"Drugstore official product images missing");
  for(const image of drugstoreImageSources){
    const url=new URL(image.src);
    assert.equal(url.origin,"https://shop.tsuruha.co.jp");
    assert.ok(url.pathname.startsWith("/media/catalog/product/"));
    assert.equal(image.srcset,null,"Hotlinked images must not generate transformed variants");
    assert.equal(image.referrerPolicy,"no-referrer");
  }
  assert.ok(await evaluate('Array.from(document.querySelectorAll("[data-drugstore-product]")).some(row=>!row.querySelector("img[data-drugstore-image]"))'),"Products without photos should remain visible");
  await evaluate('document.querySelectorAll("img[data-drugstore-image]").forEach(img=>img.loading="eager")');
  await until(()=>evaluate('Array.from(document.querySelectorAll("img[data-drugstore-image]")).some(img=>img.complete && img.naturalWidth>0)'),30000,"official drugstore hotlink loads");
  assert.ok(await evaluate('document.querySelectorAll(\'main [lang="ja"]\').length>0'),"Drugstore Japanese names missing");
  assert.equal(await evaluate('Array.from(document.querySelectorAll("main a[target=_blank]")).every(a=>a.rel.includes("noopener") && a.rel.includes("noreferrer") && a.href.startsWith("https://"))'),true);
  assert.equal(await evaluate('Boolean(document.querySelector(\'#site-sidebar-links a[href="/japan-drugstore"][aria-current="page"]\'))'),true,"Drugstore active menu missing");
  assert.equal(await evaluate('document.querySelector(\'meta[property="og:url"]\')?.content.endsWith("/japan-drugstore")'),true);
  for(const width of [320,375,820,1280]){
    await send("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:width<768});
    for(const dark of [false,true]){
      await evaluate('document.documentElement.classList.toggle("dark",'+dark+')');
      await pause(100);
      assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true,"Drugstore overflows "+width+" dark="+dark);
      assert.equal(await evaluate('Array.from(document.querySelectorAll("[data-drugstore-product] td")).every(cell=>cell.getBoundingClientRect().width>0)'),true,"Drugstore price columns hidden");
    }
  }
  await evaluate('document.documentElement.classList.remove("dark")');
  const failedDrugstorePhoto=await evaluate('(()=>{const img=document.querySelector("img[data-drugstore-image]");const row=img.closest("[data-drugstore-product]");const value={id:row.dataset.drugstoreProduct,src:img.src,copy:row.querySelector("[data-drugstore-product-copy]").textContent,prices:Array.from(row.querySelectorAll("td"),cell=>cell.textContent).join("|")};img.dispatchEvent(new Event("error"));return value;})()');
  await until(()=>evaluate('Boolean(document.querySelector(\'[data-drugstore-product="'+failedDrugstorePhoto.id+'"] [data-drugstore-image-state="failed"]\'))'),10000,"failed drugstore photo shows recovery actions");
  const failedDrugstoreState=await evaluate('(()=>{const row=document.querySelector(\'[data-drugstore-product="'+failedDrugstorePhoto.id+'"]\');const link=row.querySelector("[data-drugstore-image-state] a");return {copy:row.querySelector("[data-drugstore-product-copy]").textContent,prices:Array.from(row.querySelectorAll("td"),cell=>cell.textContent).join("|"),src:link.href,rel:link.rel};})()');
  assert.equal(failedDrugstoreState.copy,failedDrugstorePhoto.copy,"Image failure lost product information");
  assert.equal(failedDrugstoreState.prices,failedDrugstorePhoto.prices,"Image failure changed price cells");
  assert.equal(failedDrugstoreState.src,failedDrugstorePhoto.src,"Recovery link must use the original image URL");
  assert.ok(failedDrugstoreState.rel.includes("noopener") && failedDrugstoreState.rel.includes("noreferrer"));
  await evaluate('document.querySelector(\'[data-drugstore-product="'+failedDrugstorePhoto.id+'"] [data-drugstore-image-retry]\').click()');
  await until(()=>evaluate('(()=>{const img=document.querySelector(\'[data-drugstore-product="'+failedDrugstorePhoto.id+'"] img[data-drugstore-image]\');return img?.complete && img.naturalWidth>0;})()'),15000,"drugstore photo retry");
  assert.equal(await evaluate('document.querySelector(\'[data-drugstore-product="'+failedDrugstorePhoto.id+'"] img[data-drugstore-image]\').src'),failedDrugstorePhoto.src);
  assert.ok(sitemapXml.includes("/japan-drugstore</loc>"),"Drugstore missing from sitemap");
  console.log("Drugstore browser checks passed: public product catalogue, official links, active menu, OG metadata, direct official images, missing photos, visible failure and retry recovery, mobile/desktop and dark theme.");

  await send("Page.navigate",{url:"http://127.0.0.1:4300/japan-convenience"});
  await until(()=>evaluate('document.querySelector("main h1")?.textContent === "일본 편의점 신상품" && document.readyState === "complete"'),45000);
  const convenienceCount=await evaluate('document.querySelectorAll("#convenience-results > li").length');
  assert.ok(convenienceCount > 0 && convenienceCount <= 12, "Convenience page should load public products");
  for(const width of [375,1280]){
    await send("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:width===375});
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Convenience page overflows");
  }
  assert.equal(await evaluate('Boolean(document.querySelector(\'select[name="week"]\'))'),true,"Release week selector missing");
  await send("Page.navigate",{url:"http://127.0.0.1:4300/japan-convenience?chain=familymart"});
  await until(()=>evaluate('location.search.includes("chain=familymart") && document.readyState==="complete" && document.querySelectorAll("#convenience-results > li").length > 0'));
  assert.equal(await evaluate('Array.from(document.querySelectorAll("#convenience-results > li")).every(item=>item.dataset.chain==="familymart")'),true,"Chain filter was not applied");
  await send("Page.navigate",{url:"http://127.0.0.1:4300/japan-convenience?q=no-convenience-product-zzzz"});
  await until(()=>evaluate('document.querySelector("main")?.innerText.includes("조건에 맞는 상품이 없습니다")'));
  await send("Page.navigate",{url:"http://127.0.0.1:4300/japan-convenience?chain=familymart"});
  await until(()=>evaluate('location.search.includes("chain=familymart") && document.readyState==="complete" && Boolean(document.querySelector("#convenience-results")?.dataset.week) && document.querySelector("#convenience-results")?.dataset.week!=="unknown"'));
  await evaluate('document.querySelectorAll("#convenience-results img").forEach(image=>image.loading="eager")');
  await until(()=>evaluate('Array.from(document.querySelectorAll("#convenience-results img")).some(image=>image.complete && image.naturalWidth>0)'),30000);
  assert.equal(await evaluate('document.querySelectorAll("#convenience-results > li").length <= 12'),true);
  await send("Emulation.setDeviceMetricsOverride",{width:375,height:812,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Weekly image cards overflow mobile");
  await send("Page.navigate",{url:"http://127.0.0.1:4300/japan-convenience?chain=familymart&page=10000"});
  await until(()=>evaluate('document.readyState==="complete" && document.querySelectorAll("#convenience-results > li").length>0'),45000,"convenience out-of-range page clamp");
  assert.equal(await evaluate('document.querySelector(\'main nav[aria-label="페이지 이동"] a[aria-current="page"]\')?.textContent.trim()==="10000"'),false);
  const conveniencePageWeek=await evaluate('Array.from(document.querySelector(\'select[name="week"]\').options).find(option=>Number((option.textContent.match(/·\\s*([\\d,]+)개/)||[])[1]?.replaceAll(",",""))>12)?.value');
  assert.ok(conveniencePageWeek,"Pagination check needs a collected week with more than twelve products");
  await send("Page.navigate",{url:"http://127.0.0.1:4300/japan-convenience?chain=familymart&page=2&week="+encodeURIComponent(conveniencePageWeek)});
  await until(()=>evaluate('location.search.includes("page=2") && document.readyState==="complete" && document.querySelector(\'main nav[aria-label="페이지 이동"] a[aria-current="page"]\')?.textContent.trim()==="2"'));
  await evaluate('document.querySelectorAll("main [data-convenience-brand] img").forEach(image=>image.loading="eager")');
  await until(()=>evaluate('Array.from(document.querySelectorAll(\'main [data-convenience-brand] img\')).length>0 && Array.from(document.querySelectorAll(\'main [data-convenience-brand] img\')).every(img=>img.complete && img.naturalWidth>0)'),30000);
  assert.equal(await evaluate('Array.from(document.querySelectorAll(\'[data-convenience-brand="familymart"]\')).every(brand=>brand.textContent.trim()==="" && brand.querySelector("img")?.alt==="패밀리마트")'),true,"FamilyMart should use only its accessible logo");
  await send("Emulation.setDeviceMetricsOverride",{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  for (const dark of [false,true]) {
    await evaluate('document.documentElement.classList.toggle("dark",'+dark+')');
    await until(()=>evaluate('innerWidth===1280 && document.querySelector(\'main nav[aria-label="페이지 이동"] a[aria-current="page"]\')?.getBoundingClientRect().width>0'),10000,"desktop pagination layout");
    await pause(200); // Let the theme color transition finish before measuring contrast.
    const contrast=await evaluate(`(()=>{
      const active=document.querySelector('main nav[aria-label="페이지 이동"] a[aria-current="page"]');
      const style=getComputedStyle(active);
      const rgb=value=>value.match(/[0-9.]+/g).slice(0,3).map(Number).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
      const luminance=value=>{const [r,g,b]=rgb(value);return r*.2126+g*.7152+b*.0722;};
      const a=luminance(style.color),b=luminance(style.backgroundColor);
      return {ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),text:active.textContent.trim(),visible:active.getBoundingClientRect().width>0};
    })()`);
    assert.equal(contrast.text,"2");
    assert.equal(contrast.visible,true);
    assert.ok(contrast.ratio>=4.5,"Active page contrast fails in "+(dark?"dark":"light")+" theme: "+contrast.ratio);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Brand logos overflow desktop");
  }
  await evaluate('document.documentElement.classList.remove("dark")');
  await send("Emulation.setDeviceMetricsOverride",{width:375,height:812,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Brand logos overflow mobile");
  await send("Emulation.setDeviceMetricsOverride",{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  for (const dark of [false,true]) {
    await evaluate('document.documentElement.classList.toggle("dark",'+dark+')');
    const logos=await evaluate(`(()=>{
      const nav=document.querySelector('nav[aria-label="편의점 선택"]');
      return Array.from(nav.querySelectorAll("[data-convenience-brand]")).map(brand=>{
        const img=brand.querySelector("img"),surface=img.parentElement;
        return {chain:brand.dataset.convenienceBrand,text:brand.textContent.trim(),alt:img.alt,
          background:getComputedStyle(surface).backgroundColor,selectedBackground:getComputedStyle(brand.closest("a")).backgroundColor,
          imageFilter:getComputedStyle(img).filter};
      });
    })()`);
    assert.equal(logos.length,3);
    for(const logo of logos) {
      assert.equal(logo.text,"","Filter should display only logos");
      assert.ok(logo.alt.length>0,"Logo-only filters need accessible names");
      assert.equal(logo.imageFilter,"none","Brand colors should remain unchanged");
      assert.equal(logo.background,dark?"rgb(255, 255, 255)":"rgba(0, 0, 0, 0)","Logo background is wrong for current theme");
    }
  }
  await evaluate('document.documentElement.classList.remove("dark")');
  await send("Emulation.setDeviceMetricsOverride",{width:375,height:812,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Logo-only filters overflow mobile");
  console.log("Convenience brand checks passed: logo-only accessible filters, transparent light theme, white dark-theme logo backgrounds and readable pagination.");

  assert.equal(await evaluate('document.querySelector("main").innerText.includes("출시일 미확인")'),false,"Unknown-release classification should no longer appear");
  assert.equal(await evaluate('Array.from(document.querySelectorAll("#convenience-results > li")).every(item=>/이번 주 신상품|주간 신상품/.test(item.innerText) && !item.querySelector("time"))'),true,"Product cards should use weekly captions");
  assert.equal(await evaluate('Array.from(document.querySelector(\'select[name="week"]\').options).some(option=>option.value==="unknown")'),false);
  assert.deepEqual(await evaluate('Array.from(document.querySelector(\'select[name="sort"]\').options).map(option=>option.value)'),["recent","price-low","price-high"]);
  assert.equal(await evaluate('document.querySelector(\'select[name="sort"]\').value'),"recent");
  const groups=await evaluate(`(()=>{
    const root=document.querySelector("#site-sidebar-links");
    return {labels:Array.from(root.querySelectorAll("nav")).map(nav=>nav.getAttribute("aria-label")),
      city:root.querySelector('a[href="/hakata.html"]').textContent.trim(),
      travel:Array.from(root.querySelector('nav[aria-label="여행 정보 메뉴"]').querySelectorAll("a")).map(link=>new URL(link.href).pathname),
      entertainment:Array.from(root.querySelector('nav[aria-label="게임·콘텐츠 정보 메뉴"]').querySelectorAll("a")).map(link=>new URL(link.href).pathname)};
  })()`);
  assert.deepEqual(groups.labels,["홈 메뉴","기록 메뉴","여행 정보 메뉴","게임·콘텐츠 정보 메뉴"]);
  assert.equal(groups.city,"3D 도시 산책");
  assert.deepEqual(groups.travel,["/departures","/exchange-rates","/japan-weather","/japan-convenience","/japan-drugstore","/hakata.html"]);
  assert.deepEqual(groups.entertainment,["/game-deals","/release-calendar","/lck-calendar","/lck-analysis"]);
  console.log("Navigation checks passed: grouped menus, no city NEW badge and recent/price-only convenience sorting.");
  console.log("Convenience browser checks passed: collection-week fallback, weekly captions, images, filters and theme/mobile layout.");
  await send("Emulation.setDeviceMetricsOverride",{width:375,height:812,deviceScaleFactor:1,mobile:true});
  await send("Page.navigate",{url:"http://127.0.0.1:4300/japan-weather"});
  await until(()=>evaluate('document.querySelectorAll("main h2 a").length === 5'));
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Weather list overflows mobile");
  await send("Page.navigate",{url:"http://127.0.0.1:4300/game-deals"});
  await until(()=>evaluate('document.querySelectorAll("#game-deal-results > li").length > 24'),45000);
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Game filters overflow mobile");
  const firstCount=await evaluate('document.querySelectorAll("#game-deal-results > li").length');
  await until(()=>evaluate('Object.keys(document.querySelector(\'input[type="search"]\')).some(key=>key.startsWith("__reactProps"))'));
  await evaluate('document.querySelector(\'input[type="search"]\').focus()');
  await send("Input.insertText",{text:"no-game-matches-this-zzzz"});
  /* Browser input is sent after React has attached its event handlers. */
  await until(()=>evaluate('document.querySelectorAll("#game-deal-results > li").length === 0'));
  await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("조건 초기화")).click()');
  await until(()=>evaluate('document.querySelectorAll("#game-deal-results > li").length > 24'));
  await evaluate('Array.from(document.querySelectorAll("button")).find(b=>b.textContent.includes("60개 더 보기")).click()');
  await until(async()=>await evaluate('document.querySelectorAll("#game-deal-results > li").length')>firstCount,45000);
  const finalCount=await evaluate('document.querySelectorAll("#game-deal-results > li").length');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Appended game list overflows mobile");
  await send("Emulation.setDeviceMetricsOverride",{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Game filters overflow desktop");
  console.log(`Steam browser checks passed: initial=${firstCount}, appended=${finalCount}, search/reset and mobile/desktop layout verified.`);
  const libraryImages=JSON.parse(readFileSync("src/data/libraryImages.json","utf8"));
  const assetPaths=[...new Set(Object.values(libraryImages))];
  for(const path of assetPaths){
    const response=await fetch("http://127.0.0.1:4300"+path);
    assert.equal(response.status,200,"Missing packaged library image: "+path);
    assert.ok(response.headers.get("content-type")?.startsWith("image/"));
  }
  const variants=JSON.parse(readFileSync("src/data/imageVariants.json","utf8"));
  const sourceEntries=Object.entries(variants);
  assert.ok(sourceEntries.length>0,"Static image variants were not generated before build");
  const [sampleSource,sampleVariants]=sourceEntries[0];
  const smallPath=sampleVariants["384"];
  assert.ok(smallPath.startsWith("/image-variants/"),"Expected a generated small WebP");
  const smallResponse=await fetch("http://127.0.0.1:4300"+smallPath);
  assert.equal(smallResponse.status,200);assert.match(smallResponse.headers.get("content-type"),/image\/webp/);
  const smallBytes=Buffer.from(await smallResponse.arrayBuffer());
  const smallMeta=await (await import("sharp")).default(smallBytes).metadata();
  assert.ok(smallMeta.width<=384 && smallMeta.height<=1920);
  const originalBytes=await(await fetch("http://127.0.0.1:4300"+sampleSource)).arrayBuffer();
  assert.ok(smallBytes.length<originalBytes.byteLength,"Static WebP did not reduce the sample bytes");
  await send("Page.navigate",{url:"http://127.0.0.1:4300/drinks"});
  await until(()=>evaluate('document.querySelectorAll(\'img[src*="image-variants"],img[src*="library-images"]\').length >= 8'),45000);
  await evaluate('Array.from(document.querySelectorAll(\'img[src*="image-variants"],img[src*="library-images"]\')).forEach(img=>img.loading="eager")');
  await until(()=>evaluate('Array.from(document.querySelectorAll(\'img[src*="image-variants"],img[src*="library-images"]\')).every(img=>img.complete&&img.naturalWidth>0)'),30000);
  assert.equal(await evaluate('Array.from(document.querySelectorAll(\'img[src*="image-variants"],img[src*="library-images"]\')).every(img=>!img.currentSrc.includes("/_next/image"))'),true,"Drink images must use self-hosted variants");
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Drink photos overflow desktop");
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Drink photos overflow mobile");
  console.log("Library image checks passed: "+assetPaths.length+" packaged assets, self-hosted WebP variants and all 8 drink card images.");

  const restaurantSources=JSON.parse(readFileSync("data/overseas-restaurant-image-sources.json","utf8"));
  for(const image of restaurantSources){
    const response=await fetch("http://127.0.0.1:4300"+image.local);
    assert.equal(response.status,200,"Missing overseas restaurant image: "+image.id);
  }
  await send("Network.enable");
  const restaurantRequests=[];
  const recordRestaurantRequest=event=>{const data=JSON.parse(event.data);if(data.method==="Network.requestWillBeSent")restaurantRequests.push(data.params.request.url);};
  socket.addEventListener("message",recordRestaurantRequest);
  await send("Page.navigate",{url:"http://127.0.0.1:4300/restaurants/items?scope=overseas"});
  await until(()=>evaluate('document.querySelector("h1")?.textContent.includes("해외 맛집") && document.readyState==="complete"'));
  // 새 기록이 늘면 고정 샘플은 다음 페이지로 이동하므로 현재 공개 카드를 검증합니다.
  await until(()=>evaluate('document.querySelectorAll(\'main a[href^="/restaurants/"]:has(h2)\').length>0'));
  const visibleRestaurantCount=await evaluate('document.querySelectorAll(\'main a[href^="/restaurants/"]:has(h2)\').length');
  assert.ok(visibleRestaurantCount>0 && visibleRestaurantCount<=9,"Restaurant pagination is not bounded");
  await evaluate('document.querySelectorAll(\'main a[href^="/restaurants/"]:has(h2) img\').forEach(img=>img.loading="eager")');
  await until(()=>evaluate('Array.from(document.querySelectorAll(\'main a[href^="/restaurants/"]:has(h2)\')).every(card=>{const img=card.querySelector("img");return img && img.complete && img.naturalWidth>0;})'));
  const restaurantDetailHref=await evaluate('document.querySelector(\'main a[href^="/restaurants/"]:has(h2)\').getAttribute("href")');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Overseas restaurant list overflows mobile");
  const html=await(await fetch("http://127.0.0.1:4300/restaurants/items?scope=overseas")).text();
  assert.equal(html.includes("places.googleapis.com/v1/places/"),false,"Stored Google photo URL leaked into rendered list");
  await send("Emulation.setDeviceMetricsOverride",{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,"Overseas restaurant list overflows desktop");
  await send("Page.navigate",{url:"http://127.0.0.1:4300"+restaurantDetailHref});
  await until(()=>evaluate('document.readyState==="complete" && document.querySelector("main img")?.complete && document.querySelector("main img")?.naturalWidth>0'));
  await pause(1000);
  const googlePhotos=restaurantRequests.filter(url=>/^https?:\/\/[^/]*(?:googleapis\.com|googleusercontent\.com|ggpht\.com)\//.test(url));
  assert.deepEqual(googlePhotos,[],"Overseas restaurant views requested Google APIs");
  socket.removeEventListener("message",recordRestaurantRequest);
  console.log("Overseas restaurant checks passed: stored official images, mobile/desktop, detail and zero Google API/photo requests.");
  console.log("Browser checks passed: LCK mobile summary, deferred match data, detailed analysis, weather city shell.");
  await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
  await send("Page.navigate",{url:"http://127.0.0.1:4300/fukuoka.html"});
  await until(()=>evaluate('document.querySelectorAll("#places button").length===6'));
  await pause(1200);
  async function checkDetail(name){
    assert.equal(await evaluate(`(async()=>{
      const icon=document.querySelector('link[rel="icon"]');
      if(!icon || new URL(icon.href).pathname !== "/icon.svg")return false;
      const response=await fetch(icon.href);
      return response.ok && response.headers.get("content-type")?.startsWith("image/svg+xml");
    })()`),true, name+" map tab icon");
    await until(()=>evaluate('!!document.querySelector("canvas")?.dataset.overview'));
    assert.equal(await evaluate(`(async()=>{
      await document.fonts.ready;
      return document.fonts.check('13px Archive') &&
        getComputedStyle(document.querySelector('#street')).fontFamily.includes('Archive') &&
        getComputedStyle(document.querySelector('.switch')).borderRadius==='6px';
    })()`),true);
    assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll(".switch a"), a =>
      [a.pathname,a.getAttribute("aria-current")])`), [
      ["/hakata.html",name==="city"?"page":null],
      ["/fukuoka.html",name==="coast"?"page":null],
      ["/airport.html",name==="airport"?"page":null],
    ]);
    await evaluate('document.querySelector("#season button:last-child").click()');
    await until(()=>evaluate('document.querySelector("canvas").dataset.season==="3"'));
    await evaluate('document.querySelector("#season button:first-child").click()');
    await until(()=>evaluate('document.querySelector("canvas").dataset.season==="0"'));
    console.log("RENDER",name,await evaluate('JSON.parse(document.querySelector("canvas").dataset.overview)'));
    await evaluate(`document.querySelector('#play').click();document.querySelector('#places button:nth-child(2)').click()`);
    await until(()=>evaluate('document.querySelector("canvas").dataset.detail==="2" && document.querySelector("canvas").dataset.idle==="true"'),90000);
    await evaluate('document.querySelector("#quality").click()');
    await until(()=>evaluate('document.querySelector("canvas").dataset.detail==="0"'));
    await evaluate('document.querySelector("#quality").click()');
    await until(()=>evaluate('document.querySelector("canvas").dataset.detail==="2"'));
    await evaluate(`document.querySelector('canvas').dataset.idle='false';document.querySelector('#street').value=String(${name==='city'?8:0});document.querySelector('#street').dispatchEvent(new Event('change'))`);
    await until(()=>evaluate('document.querySelector("canvas").dataset.idle==="true" && !document.querySelector("#places .on") && document.querySelector("#scale").innerText.length>0'),90000);
    assert.equal(await evaluate('document.querySelector("#street").options.length'), name==="city"?27:name==="airport"?26:18);
    const walks=await evaluate(`Array.from(document.querySelector('#street').options).map(o=>o.text)`);
    for(const shop of ["요시노야","스키야","마츠야","야요이켄","이자카야","야키토리집"])assert.ok(walks.includes(shop));
    for(const walk of name==="city"?["구시다 신사 참배길","텐진 중앙공원","역 환승 통로"]:name==="airport"?["공항 국내선","국내선 전망 데크","미카사강","국제선 주기장","공항 순찰로"]:["박물관 산책로"]){
      assert.ok(walks.includes(walk));
      await evaluate(`(()=>{
        const select=document.querySelector('#street');
        document.querySelector('canvas').dataset.idle='false';
        select.selectedIndex=${walks.indexOf(walk)};
        select.dispatchEvent(new Event('change'));
      })()`);
      await until(()=>evaluate('document.querySelector("canvas").dataset.idle==="true" && document.querySelector("canvas").dataset.detail==="2"'));
    }
    for(const walk of name==="city"?["나카강 다리","나카스 이자카야 거리"]:name==="airport"?["하카타역 동쪽","공항 국제선","공항 국내선","활주로 · 관제탑","착륙 지점","미카사강","산노 공원","관제탑 청사","공항 소방대","화물 터미널","국제선 주차동","국제선 출입구","활주로 대기선","공항 순찰로","국제선 주기장"]:["해안 다리","모모치 식당가","마리존 부두","모모치 물가"]){
      assert.ok(walks.includes(walk));
    }
    if(name==="city"){
      assert.equal(await evaluate('!!window.fukuokaData || !!window.buildAirportDistrict || !!document.querySelector("#ride-plane")'),false);
      assert.ok(!walks.some(label=>/공항|동쪽|활주로/.test(label)));
      const destinations=await evaluate(`Array.from(document.querySelector('#street').options).slice(-5).map(o=>o.text)`);
      assert.deepEqual(destinations,["야타이 보행로","버스 승강장","택시 승강장","하카타 한큐 · KITTE","역 환승 통로"]);
    }
    await evaluate(`document.querySelector('#experience').click()`);
    assert.equal(await evaluate('document.querySelector("#explore").hidden'),false);
    assert.equal(await evaluate('document.querySelector("#footpath").options.length'),name==="city"?8:name==="airport"?4:8);
    // A weather change must update lighting even with the simulation clock paused.
    await evaluate(`(()=>{
      const weather=document.querySelector("#weather");
      weather.value="cloud";weather.dispatchEvent(new Event("change"));
    })()`);
    assert.equal(await evaluate("document.body.dataset.weather"),"cloud");
    for (const ride of name==="city"?["train","local","boat","bus"]:name==="airport"?["plane","shuttle"]:["bus","boat"]){
      await evaluate(`document.querySelector('#ride-${ride}').click()`);
      await until(()=>evaluate(`document.querySelector("canvas").dataset.ride==="${ride}" && document.querySelector("#tripName").textContent.includes("·")`));
      await evaluate(`document.querySelector('#play').click()`);
      await until(()=>evaluate('document.querySelector("canvas").dataset.idle==="true"'));
      await evaluate('document.querySelector("#leave").click()');
    }
    await evaluate(`(()=>{
      const weather=document.querySelector('#weather');
      weather.value='rain';weather.dispatchEvent(new Event('change'));
      const slider=document.querySelector('#hours');
      slider.value='780';slider.dispatchEvent(new Event('input'));
      document.querySelector('#walkIn').click();
    })()`);
    await until(()=>evaluate('document.body.hasAttribute("data-foot") && document.querySelector("canvas").dataset.detail==="2"'));
    assert.equal(await evaluate('document.querySelector("#dial").textContent'),"13:00");
    assert.equal(await evaluate("document.body.dataset.weather"),"rain");
    await until(()=>evaluate('Number(document.querySelector("canvas").dataset.wet)>.7'));
    assert.ok(await evaluate('Number(document.querySelector("canvas").dataset.wet)>.7'),"rain wets paving even while paused");
    await evaluate('document.querySelector("#ahead").click()');
    await pause(400);
    await evaluate('document.querySelector("#leave").click()');
    assert.equal(await evaluate('document.body.hasAttribute("data-foot")'),false);
    await evaluate(`(()=>{
      const weather=document.querySelector('#weather');weather.value='clear';weather.dispatchEvent(new Event('change'));
      document.querySelector('#cycle').click();
    })()`);
    assert.equal(await evaluate("document.body.dataset.weather"),"clear");
    await until(()=>evaluate('document.querySelector("#dial").textContent!=="13:00"'));
    await evaluate('document.querySelector("#cycle").click()');
    console.log("Transit tracking, walking, time controls and weather passed",name);
    await until(()=>evaluate('document.querySelector("canvas").dataset.idle==="false"'));
    console.log("Detail, pause, lightweight mode and wake passed",name);
  }
  await checkDetail("coast");
  const sceneCheck=await evaluate(`(()=>{
    const canvas=document.querySelector("canvas"),gl=canvas.getContext("webgl2")||canvas.getContext("webgl");
    const data=new Uint8Array(4);gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);
    document.querySelector("#places button:nth-child(2)").click();
    document.querySelector("#sky button:last-child").click();
    document.querySelector("#season button:nth-child(3)").click();
    return [data[3],document.querySelectorAll("button.on").length];
  })()`);
  assert.deepEqual(sceneCheck,[255,3]);
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await evaluate('document.querySelector(".switch a:first-child").click()');
  await until(()=>evaluate('document.querySelectorAll("#places button").length===7'));
  assert.equal(await evaluate(`(()=>{
    const canvas=document.querySelector("canvas"),gl=canvas.getContext("webgl2")||canvas.getContext("webgl");
    const data=new Uint8Array(4);gl.readPixels(canvas.width>>1,canvas.height>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);
    document.querySelector("#sky button:last-child").click();
    document.querySelector("#places button:nth-child(6)").click();
    return data[3]===255 && document.querySelector("#places .on").innerText==="텐진" &&
      location.pathname==="/hakata.html" && document.documentElement.scrollWidth<=innerWidth;
  })()`),true);
  await checkDetail("city");
  // Link scrapers only see the initial HTML. Verify the public JPEG without starting WebGL again.
  const share = await evaluate(`(async()=>{
    const html=await (await fetch("/hakata.html")).text();
    const doc=new DOMParser().parseFromString(html,"text/html");
    const og=key=>doc.head.querySelector('meta[property="og:'+key+'"]')?.content;
    const image=new URL(og("image"));
    const response=await fetch(image.pathname);
    const bitmap=await createImageBitmap(await response.blob());
    const valid=response.ok && image.origin===new URL(og("url")).origin &&
      image.protocol==="https:" && response.headers.get("content-type")===og("image:type") &&
      bitmap.width===Number(og("image:width")) && bitmap.height===Number(og("image:height"));
    bitmap.close();
    return !!(valid && og("description") && og("title"));
  })()`);
  assert.ok(share,"Hakata share preview needs a valid public image and description");
  await evaluate('document.querySelector(".switch a:last-child").click()');
  await until(()=>evaluate('location.pathname==="/airport.html" && document.body.dataset.area==="airport" && document.querySelector("canvas")?.dataset.overview'));
  assert.equal(await evaluate(`(()=>{
    const tabs=document.querySelector(".switch").getBoundingClientRect();
    const street=document.querySelector("#street").getBoundingClientRect();
    return tabs.left>=0 && tabs.right<=innerWidth && tabs.bottom<=street.top &&
      !document.querySelector("#ride-train") && !window.hakataShops &&
      document.querySelector("#places .on").innerText==="전경";
  })()`),true);
  await checkDetail("airport");
  assert.deepEqual(shaderErrors,[]);
  await evaluate('document.querySelector("a.brand").click()');
  await until(()=>evaluate(`location.pathname==="/" && !!document.querySelector('main a[href="/hakata.html"]')`));
  // The CSS background can finish after navigation, especially on the mobile viewport.
  await until(()=>evaluate(`performance.getEntriesByType("resource").some(entry=>entry.name.endsWith("/thumbnails/hakata.webp"))`));
  for (const width of [390,1280]) {
    await send("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:width===390});
    await pause(500);
    const layout=await evaluate(`(()=>{
      const card=document.querySelector('main a[href="/hakata.html"]');
      const menu=document.querySelector('nav[aria-label="여행 정보 메뉴"] a[href="/hakata.html"]');
      const resources=performance.getEntriesByType('resource').map(entry=>entry.name);
      return [!!menu,card.getBoundingClientRect().right<=innerWidth,
        getComputedStyle(card.parentElement).gridTemplateColumns.split(' ').length,
        resources.some(url=>url.endsWith('/thumbnails/hakata.webp')),
        resources.some(url=>url.includes('/momochi/')||url.endsWith('/hakata.html')||url.endsWith('/fukuoka.html')||url.endsWith('/airport.html'))];
    })()`);
    assert.deepEqual(layout,[true,true,width===390?1:3,true,false]);
  }
  await evaluate(`document.querySelector('main a[href="/hakata.html"]').click()`);
  await until(()=>evaluate(`location.pathname==="/hakata.html" && document.body.dataset.area==="city" &&
    !!document.querySelector(".switch a:first-child[aria-current=page]")`));
  await evaluate(`document.querySelector(".switch a:nth-child(2)").click()`);
  await until(()=>evaluate(`location.pathname==="/fukuoka.html" &&
    !!document.querySelector(".switch a:nth-child(2)[aria-current=page]")`));
  await send("Page.navigate",{url:"http://127.0.0.1:4300/hakata.html#airport"});
  await until(()=>evaluate(`location.pathname==="/airport.html" &&
    document.querySelector("#places .on")?.innerText==="후쿠오카공항"`));
  console.log("Hakata default, Momochi switch, responsive grid and static-only preview passed.");
  console.log("Hakata mobile scene, Tenjin view, district switch and framing passed.");
  console.log("Fukuoka WebGL scene, landmark, sky and season controls passed.");
  assert.deepEqual(optimizationRequests,[],"Pages requested image transformations despite disabled optimization");
  console.log("Image delivery checks passed: self-hosted variants and no Vercel image optimization requests across tested pages.");
} catch(error) {console.error(serverLog.slice(-3000));throw error;}
finally {socket?.close();server.kill("SIGTERM");chrome.kill("SIGTERM");await pause(500);rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:100});}
