import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as React from "react";
import * as jsx from "react/jsx-runtime";
import * as icons from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadDiscovery } from "./helpers/discovery.mjs";
const model=loadDiscovery("src/lib/homeMagazine.ts");
const entry=(id,group="content",image="/library-images/sample.webp")=>({id,group,image,title:id,label:group,href:"/reviews/"+id,rating:null,detail:"",createdAt:"2026-12-21T00:00:00Z"});
test("hero selection skips missing photos and keeps an eligible old pinned record",()=>{
 const entries=[entry("no","recipes",null),entry("photo","travel")],pin=entry("older","restaurants");
 assert.equal(model.featuredHomeEntry(entries,pin).id,"older");
 assert.equal(model.featuredHomeEntry(entries,{...pin,image:null}).id,"photo");
 assert.equal(model.featuredHomeEntry([entries[0]],null),null);
});
test("recent and category browsing avoid duplicating the hero and visible records",()=>{
 const entries=[entry("hero"),entry("a"),entry("b","restaurants"),entry("c","travel"),entry("d","drinks"),entry("e","recipes"),entry("older","restaurants")];
 const visible=model.recentHomeEntries(entries,"hero");
 assert.deepEqual(Array.from(visible,x=>x.id),["a","b","c","d"]);
 assert.deepEqual(Array.from(model.recentHomeEntries(entries,"hero","recipes"),x=>x.id),["e"]);
 const browse=model.exploreHomeEntries(entries,["hero",...visible.map(x=>x.id)]);
 assert.equal(browse.find(x=>x.value==="restaurants").entry.id,"older");
 assert.equal(browse.find(x=>x.value==="content").entry,null);
});
test("featured references accept only local record detail routes without credentials or extra parameters",()=>{
 for(const raw of ["/travel/trip","https://syun-archive.vercel.app/drinks/abc","/restaurants/%ED%95%9C%EA%B8%80"]){assert.ok(model.homeRecordReference(raw),raw);}
 for(const raw of ["https://evil.test/travel/id","//evil.test/travel/id","https://u:p@syun-archive.vercel.app/travel/id","/api/account/nickname","/recipes/id","/reviews/id/edit","/travel/id?q=x","/travel/a%2Fb","/travel/%ZZ","/travel/id#x","javascript:alert(1)"]){assert.equal(model.homeRecordReference(raw),null,raw);}
});
function loadComponent(path,modules){
 const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,Intl,Date,require:name=>{
 if(!(name in modules))throw Error("Unexpected "+name);return modules[name];
 }});return exports;
}
const css={default:new Proxy({},{get:(_t,key)=>String(key)})};
test("magazine renders real titles, uncropped poster/whisky areas, recipe ingredients and accessible tabs",()=>{
 const {HomeRecentEntries}=loadComponent("src/components/home/HomeRecentEntries.tsx",{
 react:React,"react/jsx-runtime":jsx,"lucide-react":icons,"@/lib/homeMagazine":model,
 "next/link":{default:({children,href,...props})=>React.createElement("a",{href,...Object.fromEntries(Object.entries(props).filter(([key])=>key!=="prefetch"))},children)},
 "next/image":{default:({src,alt})=>React.createElement("img",{src,alt})},"./HomeMagazine.module.css":css,
 });
 const html=renderToStaticMarkup(React.createElement(HomeRecentEntries,{entries:[entry("대표","travel"),entry("포스터"),entry("술","drinks"),{...entry("콩불","recipes",null),preview:"콩나물\n대패삼겹"}],discoveries:React.createElement("div",null,"주간 신상품")}));
 assert.match(html,/data-home-featured/);assert.match(html,/data-fit="contain"/);assert.match(html,/role="tablist"/);
 assert.match(html,/aria-selected="true"/);assert.match(html,/콩나물/);assert.match(html,/요리 노트/);assert.match(html,/주간 신상품/);
 assert.ok(!html.includes("평점"));assert.equal((html.match(/data-home-record=/g)||[]).length,3);
 const empty=renderToStaticMarkup(React.createElement(HomeRecentEntries,{entries:[],partial:true}));
 assert.match(empty,/조회가 지연/);assert.ok(!empty.includes("data-home-featured"));
});
function actionHarness(options={}){
 const calls=[];
 const db={auth:{getUser:async()=>({data:{user:options.guest?null:{id:"owner",email_confirmed_at:"2026-01-01",is_anonymous:false}}})},
 rpc:async()=>({data:options.dbAdmin!==false,error:null}),
 from:table=>({upsert:async value=>{calls.push(["save",table,value]);return {error:options.error};},delete:()=>({eq:async()=>{calls.push(["clear",table]);return {error:options.error};}})})};
 const api=loadDiscovery("src/app/admin/home/actions.ts",{
 "next/cache":{updateTag:tag=>calls.push(["tag",tag]),revalidatePath:path=>calls.push(["path",path])},
 "@/lib/supabase/server":{createSupabaseServerClient:async()=>db},
 "@/lib/admin":{isAdminUser:()=>options.admin!==false},"@/lib/homeMagazine":model,
 "@/data/homeFeed":{readHomeRecord:async(source,id)=>{calls.push(["read",source,id]);return options.missing?null:entry(id,"travel",options.noPhoto?null:"/library-images/a.webp");}},
 });
 return {calls,api};
}
function form(record="/travel/old"){const f=new FormData();f.set("record",record);return f;}
test("featured changes verify current admin identity and DB authority before writing",async()=>{
 for(const options of [{guest:true},{admin:false},{dbAdmin:false}]){
 const h=actionHarness(options);assert.ok((await h.api.saveHomeFeatured({},form())).error);assert.equal(h.calls.length,0);
 }
});
test("featured save resolves a real photo, expires home caches, and supports automatic mode",async()=>{
 const h=actionHarness();assert.equal((await h.api.saveHomeFeatured({},form())).saved,true);
 assert.equal(h.calls.find(x=>x[0]==="save")[2].record_id,"old");
 assert.ok(h.calls.some(x=>x[0]==="tag"&&x[1]==="home-featured"));
 const auto=form();auto.set("mode","auto");assert.equal((await h.api.saveHomeFeatured({},auto)).saved,true);
 assert.ok(h.calls.some(x=>x[0]==="clear"));
});
test("invalid, missing and photo-less records or failed writes never report a saved selection",async()=>{
 for(const [options,url] of [[{},"https://evil.test/travel/id"],[{missing:true},"/travel/id"],[{noPhoto:true},"/travel/id"],[{error:{}},"/travel/id"]]){
 const h=actionHarness(options);assert.ok((await h.api.saveHomeFeatured({},form(url))).error);
 assert.ok(!h.calls.some(x=>x[0]==="tag"));
 }
});

test("weekly discovery keeps chain previews in the selected week and isolates failed chains",async()=>{
 const calls=[];
 const chainModel=loadDiscovery("src/lib/japanConvenience.ts");
 const read=async options=>{
   calls.push(options);
   if(options.chain==="lawson")throw Error("offline");
   return {state:"ready",week:"2026-12-14",items:[{id:options.chain||"all",chain:options.chain||"familymart",image_url:options.chain==="seven_eleven"?"https://www.sej.co.jp/a.jpg":"https://www.family.co.jp/a.jpg",product_name:"実際の商品",price_jpy:250}],count:1,weeks:[],collectedAt:null,page:1};
 };
 const modules={
 "react/jsx-runtime":jsx,"lucide-react":icons,
 "next/link":{default:({children,href})=>React.createElement("a",{href},children)},
 "@/data/japanConvenience":{getJapanConvenienceItems:read},
 "@/components/discovery/ConvenienceArtwork":{ConvenienceArtwork:({name})=>React.createElement("span",null,name)},
 "@/components/discovery/ConvenienceBrand":{ConvenienceBrand:({chain})=>React.createElement("span",null,chain)},
 "@/lib/japanConvenience":chainModel,"./HomeMagazine.module.css":css,
 };
 const component=loadComponent("src/components/home/HomeConvenience.tsx",modules);
 const html=renderToStaticMarkup(await component.HomeConvenience());
 assert.equal(calls.length,4);assert.ok(calls.slice(1).every(x=>x.week==="2026-12-14"));
 assert.match(html,/familymart/);assert.match(html,/seven_eleven/);assert.match(html,/250 JPY/);
 assert.match(html,/week=2026-12-14/);assert.ok(!html.includes("undefined"));
 const failed=loadComponent("src/components/home/HomeConvenience.tsx",{...modules,"@/data/japanConvenience":{getJapanConvenienceItems:async()=>{throw Error("private DB error");}}});
 const fallback=renderToStaticMarkup(await failed.HomeConvenience());
 assert.match(fallback,/조회가 지연/);assert.ok(!fallback.includes("private DB error"));
});
test("pinned lookup caches only public selection and expires with every eligible board tag",async()=>{
 const caches=[];let deleted=false;let settingError=false;
 const api=loadDiscovery("src/data/homeFeatured.ts",{
 "next/cache":{unstable_cache:(work,key,options)=>{caches.push(options);return work;}},
 "@/lib/supabase/public":{createSupabasePublicClient:()=>({from:()=>({select:fields=>{assert.equal(fields,"source,record_id");return {eq:()=>({abortSignal:()=>({maybeSingle:async()=>({data:{source:"travel",record_id:"old"},error:settingError?{}:null})})})};}})})},
 "@/data/homeFeed":{readHomeRecord:async()=>deleted?null:entry("old","travel")},
 });
 assert.equal((await api.getHomeFeatured()).id,"old");
 deleted=true;assert.equal(await api.getHomeFeatured(),null);
 settingError=true;assert.equal(await api.getHomeFeatured(),null);
 for(const tag of ["reviews","watchlist","merchandise-reviews","restaurants","travel","drinks","home-featured"])assert.ok(caches.some(x=>x.tags.includes(tag)));
});
