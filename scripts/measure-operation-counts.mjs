import fs from "node:fs";import vm from "node:vm";import path from "node:path";import {createRequire} from "node:module";
const require=createRequire(path.join(process.cwd(),"package.json")),ts=require("typescript");
function load(file,modules={},globals={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,URL,URLSearchParams,AbortSignal,console,require:name=>name==="server-only"?{}:name in modules?modules[name]:(()=>{throw Error("Unmocked "+name)})(),...globals});return exports;}
function memo(fn){const map=new Map();return(...args)=>{const key=JSON.stringify(args);if(!map.has(key)){const p=Promise.resolve(fn(...args));map.set(key,p);p.catch(()=>map.delete(key));}return map.get(key);};}
let time=Date.parse("2026-11-18T03:00:00Z");class Clock extends Date{constructor(...args){super(...(args.length?args:[time]));}static now(){return time;}}
const id="11111111-1111-4111-8111-111111111111";let reads=0,signs=0;
const client={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>{reads++;return{data:{user_id:id,avatar_path:id+"/avatar.webp"}};}})})}),storage:{from:()=>({createSignedUrl:async(p)=>{signs++;return{data:{signedUrl:"https://bench.supabase.co/storage/v1/object/sign/profile-photos/"+p+"?token=fixture"}};}})}};
const avatar=load("src/data/authorPhoto.ts",{"next/cache":{unstable_cache:memo},"@supabase/supabase-js":{createClient:()=>client},"@/lib/memberProfile":{profilePhotoBucket:"profile-photos",profilePhotoPath:id=>id+"/avatar.webp"}},{Date:Clock,process:{env:{NEXT_PUBLIC_SUPABASE_URL:"https://bench.supabase.co",SUPABASE_SERVICE_ROLE_KEY:"fixture-only"}},fetch:()=>{throw Error("Unexpected network")}});
for(let i=0;i<10;i++)await avatar.getAuthorPhoto("user_id",id);
const author={requests:10,profileReads:reads,signCalls:signs};time+=6*60000;const prior=signs;await avatar.getAuthorPhoto("user_id",id);author.signCallsAfterIdle=signs-prior;
const model=load("src/lib/exchangeRateModel.ts");let fetchCalls=0,networkCalls=0,active=0,maxConcurrent=0;const rawCache=new Map();
const rates=load("src/data/exchangeRates.ts",{"next/cache":{unstable_cache:memo},"@/lib/exchangeRateModel":model,"@/lib/apiMonitoring":{observeApi:(_s,op)=>op()},"@/lib/apiMonitoringModel":{ApiRequestError:Error,httpObservation:()=>({state:"network-error"})}},{Date:Clock,process:{env:{KOREAEXIM_API_KEY:"fixture-only"}},fetch:async raw=>{
 fetchCalls++;const url=new URL(raw);if(!rawCache.has(url.href)){networkCalls++;active++;maxConcurrent=Math.max(active,maxConcurrent);await new Promise(r=>setTimeout(r,1));active--;rawCache.set(url.href,true);}
 const d=url.searchParams.get("searchdate");const weekday=new Date(d.slice(0,4)+"-"+d.slice(4,6)+"-"+d.slice(6,8)).getUTCDay();
 return{ok:true,json:async()=>weekday===0||weekday===6?[]:[{result:1,cur_unit:"JPY(100)",deal_bas_r:"900"},{result:1,cur_unit:"USD",deal_bas_r:"1400"},{result:1,cur_unit:"EUR",deal_bas_r:"1500"}]};
}});
for(let i=0;i<10;i++){const value=await rates.getExchangeRateSnapshot(true);if(!value?.rates.some(r=>r.code==="JPY"))throw Error("Fixture snapshot unavailable");}
console.log(JSON.stringify({author,homeRates:{requests:10,fetchInvocations:fetchCalls,coldUpstreamRequests:networkCalls,maxConcurrent}}));
