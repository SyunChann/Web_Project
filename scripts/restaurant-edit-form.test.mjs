import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadDiscovery } from "./helpers/discovery.mjs";
const require=createRequire(import.meta.url);
function loadTsx(path,modules){
 const exports={};
 vm.runInNewContext(ts.transpileModule(fs.readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,{
   exports,URL,File,FormData,require:name=>{
    if(name==="react"||name==="react/jsx-runtime")return require(name);
    if(!(name in modules))throw Error("Unexpected dependency: "+name);
    return modules[name];
   },
 });
 return exports;
}
const {storedRestaurantPhoto}=loadDiscovery("src/lib/restaurantPhotos.ts");
const {canManageContent}=loadDiscovery("src/lib/contentPermissions.ts",{"@/lib/admin":{isAdminUser:user=>user?.role==="admin"}});
const {loginHref}=loadDiscovery("src/lib/returnTo.ts");
const {OverseasRestaurantsReviewForm}=loadTsx("src/components/restaurants/overseas/OverseasRestaurantsReviewForm.tsx",{
 "@/lib/thumbnailUpload":{uploadFormThumbnail:async data=>data},
 "@/components/DraftForm":{DraftForm:({children})=>createElement("div",null,children)},
 "@/components/SubmitButton":{SubmitButton:({children})=>createElement("button",{type:"submit"},children)},
 "next/link":{__esModule:true,default:({href,children})=>createElement("a",{href},children)},
 "@/components/ThumbnailImage":{ThumbnailImage:({src,alt})=>createElement("img",{src,alt})},
 "@/lib/restaurantPhotos":{storedRestaurantPhoto},
 "@/components/PlaceSearch":{PlaceSearch:()=>createElement("div",{"data-place-search":"true"})},
});
const fixture={id:"restaurant-edit",scope:"overseas",title:"Visit",storeName:"Cafe",authorId:"owner",address:"Address",latitude:35,longitude:139,placeId:"place",mapUrl:"https://www.google.com/maps/place",thumbnail:"",summary:"Summary",review:"Review",rating:4,visitedAt:"2026-07-08",updatedAt:"2026-12-11T00:00:00Z"};
function pageFor(user,item=fixture){
 return loadTsx("src/app/restaurants/[id]/edit/page.tsx",{
  "@/lib/returnTo":{loginHref},
  "next/navigation":{notFound:()=>{throw Error("not-found");},redirect:location=>{const error=Error("redirect");error.location=location;throw error;}},
  "@/app/actions/restaurants":{updateRestaurantReview:async()=>{}},
  "@/components/AppNav":{AppNav:({active})=>createElement("nav",{"data-active":active})},
  "@/components/restaurants/RestaurantReviewForm":{RestaurantsReviewForm:()=>createElement("div",{"data-domestic-form":"true"})},
  "@/components/restaurants/overseas/OverseasRestaurantsReviewForm":{OverseasRestaurantsReviewForm},
  "@/data/restaurants":{getRestaurantsReview:async()=>item},
  "@/lib/contentPermissions":{canManageContent},
  "@/lib/supabase/session":{getSupabaseServerSession:async()=>({user})},
 }).default;
}
test("overseas edit renders the actual photo upload for both its owner and an admin editing another author's post",async()=>{
 for(const user of [{id:"owner"},{id:"admin",role:"admin"}]){
  const page=await pageFor(user)({params:Promise.resolve({id:fixture.id})});
  const html=renderToStaticMarkup(page);
  assert.match(html,/<input[^>]*type="file"[^>]*name="thumbnail_file"|<input[^>]*name="thumbnail_file"[^>]*type="file"/);
  assert.match(html,/data-place-search="true"/);
  assert.match(html,/name="visitedAt"[^>]*value="2026-07-08"/);
  assert.match(html,/data-active="overseas-restaurants-map"/);
  assert.equal(html.includes('data-domestic-form="true"'),false);
 }
});
test("domestic edit keeps the domestic form",async()=>{
 const html=renderToStaticMarkup(await pageFor({id:"owner"},{...fixture,scope:"domestic"})({params:Promise.resolve({id:fixture.id})}));
 assert.match(html,/data-domestic-form="true"/);assert.match(html,/data-active="domestic-restaurants-map"/);
});
test("unauthenticated users and other non-admin authors cannot reach the edit form",async()=>{
 await assert.rejects(()=>pageFor(null)({params:Promise.resolve({id:fixture.id})}),error=>error.message==="redirect"&&error.location.startsWith("/login"));
 await assert.rejects(()=>pageFor({id:"other"})({params:Promise.resolve({id:fixture.id})}),error=>error.message==="redirect"&&error.location==="/restaurants/"+fixture.id);
});
test("a missing restaurant still returns not found",async()=>{
 await assert.rejects(()=>pageFor({id:"admin",role:"admin"},null)({params:Promise.resolve({id:fixture.id})}),/not-found/);
});

test("editing a manual place does not submit invented zero coordinates",async()=>{
 for(const [latitude,longitude,expected] of [[undefined,undefined,""],[0,0,"0"]]){
  const html=renderToStaticMarkup(await pageFor({id:"owner"},{...fixture,latitude,longitude})({params:Promise.resolve({id:fixture.id})}));
  assert.match(html,new RegExp('name="latitude"[^>]*value="'+expected+'"'));
  assert.match(html,new RegExp('name="longitude"[^>]*value="'+expected+'"'));
 }
});
