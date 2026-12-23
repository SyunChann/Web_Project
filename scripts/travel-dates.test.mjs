import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as React from "react";
import * as jsx from "react/jsx-runtime";
import * as icons from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadDiscovery } from "./helpers/discovery.mjs";
const dates=loadDiscovery("src/lib/travelDates.ts");
test("travel periods preserve real calendar dates, one-day trips and year boundaries",()=>{
 assert.equal(dates.formatTravelPeriod("2026-07-10","2026-07-13"),"2026.07.10 ~ 2026.07.13");
 assert.equal(dates.formatTravelPeriod("2026-07-10","2026-07-10"),"2026.07.10");
 assert.equal(dates.formatTravelPeriod("2025-12-31","2026-01-02"),"2025.12.31 ~ 2026.01.02");
 assert.equal(dates.formatTravelPeriod(null,null),"여행일 미입력");
 for(const value of ["2026-02-31","bad","2026-13-01","2026-01-01T00:00:00Z",undefined])assert.equal(dates.validTravelDate(value),null);
 assert.equal(dates.validTravelDate("2024-02-29"),"2024-02-29");
});
test("only travel switches RPC and default sort; explicit creation order and other lists remain supported",async()=>{
 const calls=[];
 const data=loadDiscovery("src/data/contentPage.ts",{
 "@/lib/supabase/public":{createSupabasePublicClient:()=>({rpc:async(name,args)=>{calls.push({name,args});return {data:{items:[],total_count:0,page:1},error:null};}})}
 });
 await data.fetchContentPage("travel",{});
 assert.equal(calls[0].name,"travel_list_page_v2");assert.equal(calls[0].args.p_sort,"travel-desc");
 assert.ok(!("p_section" in calls[0].args));assert.ok(!("p_status" in calls[0].args));
 await data.fetchContentPage("travel",{sort:"created-desc"});
 assert.equal(calls[1].args.p_sort,"created-desc");
 for(const section of ["watchlist","restaurants"]){
 await data.fetchContentPage(section,{});
 assert.equal(calls.at(-1).name,"archive_list_page_v1");assert.equal(calls.at(-1).args.p_sort,"created-desc");
 }
});
test("travel cards show trip periods prominently while retaining creation order links and small creation metadata",async()=>{
 const queries=[];
 const modules={
 "@/components/common/ContentManagementActions":{ContentManagementActions:()=>null},
 "@/lib/contentPermissions":{canManageContent:()=>false},
 "@/lib/supabase/session":{getSupabaseServerSession:async()=>({user:null})},
 "react/jsx-runtime":jsx,"lucide-react":icons,
 "next/link":{default:({href,children,prefetch:_prefetch,...props})=>React.createElement("a",{href,...props},children)},
 "@/lib/travelDates":dates,
 "@/lib/referenceContent":{isReferenceContent:()=>false,contentRating:()=>"4"},
 "@/components/AuthorBadge":{AuthorBadge:()=>null},
 "@/components/MobileFilterDetails":{MobileFilterDetails:({children})=>React.createElement("div",null,children)},
 "@/components/AppNav":{AppNav:()=>null},
 "@/components/ThumbnailImage":{ThumbnailImage:()=>null},
 "@/components/Pagination":{default:({getHref})=>React.createElement("a",{href:getHref(2)},"2")},
 "@/data/travel":{categoryLabel:()=>"일본",categoryTheme:()=>({badge:""}),getTravelPostsPage:async options=>{
 queries.push(options);return {count:10,page:1,error:null,items:[{travel:{id:"trip",category:"japan",tripTitle:"여행",storeName:"장소",thumbnail:"",rating:4,summary:"메모",createdAt:"2026-12-22",authorName:null},placeCount:2,travelStart:"2026-07-10",travelEnd:"2026-07-13"}]};}},
 };
 const exports={};
 vm.runInNewContext(ts.transpileModule(readFileSync("src/app/travel/items/page.tsx","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,Intl,Date,Number,URLSearchParams,require:name=>{if(!(name in modules))throw Error(name);return modules[name];}});
 const html=renderToStaticMarkup(await exports.default({searchParams:Promise.resolve({q:"도쿄"})}));
 assert.equal(queries[0].sort,"travel-desc");assert.match(html,/여행일 최신순/);
 assert.match(html,/2026.07.10 ~ 2026.07.13/);assert.match(html,/작성일/);
 assert.match(html,/data-travel-start="2026-07-10"/);assert.match(html,/sort=created-desc/);
 assert.ok(!html.includes("sort=travel-desc"));
 await exports.default({searchParams:Promise.resolve({sort:"created-desc"})});
 assert.equal(queries.at(-1).sort,"created-desc");
});
