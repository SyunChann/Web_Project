import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import * as React from "react";
import * as jsx from "react/jsx-runtime";
import * as icons from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";

const stub = ({children}) => React.createElement("div", null, children);
const Link = ({href, children, ...props}) => React.createElement("a", {href,...props}, children);
function load(path, dependencies) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,
  }}).outputText,{exports,Date,Intl,URL,URLSearchParams,Map,Set,Number,console,
    require:name=>{
      if(name==="react/jsx-runtime")return jsx;
      if(name==="react")return React;
      if(name==="next/link")return {default:Link};
      if(name==="lucide-react")return icons;
      if(name in dependencies)return dependencies[name];
      if(name.startsWith("@/components/")&&!name.endsWith(".css"))return new Proxy({},{get:()=>stub});
      throw Error("Unexpected dependency "+name);
    },
  });
  return exports;
}
const remove=async()=>{};
const actionModules={
 "@/app/actions/reviews":{deleteReview:remove},
 "@/app/actions/watchlist":{deleteWatchlistItem:remove},
 "@/app/actions/merchandise":{deleteMerchandiseReview:remove},
 "@/app/actions/restaurants":{deleteRestaurantReview:remove},
 "@/app/actions/travel":{deleteTravel:remove,updateTravel:remove},
 "@/components/common/DeleteContentButton":{DeleteContentButton:()=>React.createElement("button",{type:"button"},"삭제")},
};
const {ContentManagementActions}=load("src/components/common/ContentManagementActions.tsx",actionModules);
const {ReferenceContentPage}=load("src/components/ReferenceContentPage.tsx",{});
const fixture={
 id:"reference",authorId:"owner",title:"안내",tripTitle:"여행",storeName:"장소",type:"movie",category:"other",
 genre:[],tags:[],rating:4,summary:"요약",review:"공식 자료\n\nhttps://example.com/source",thumbnail:"",
 createdAt:"2026-12-01T00:00:00Z",updatedAt:"2026-12-01T00:00:00Z",scope:"overseas",
 itinerary:[],visitedAt:"2026-07-01",address:"",city:"",
};
const canManageContent=(user,author)=>Boolean(user&&(user.id===author||user.admin));
function modules(user, item=fixture) {
 const page={items:[item],count:1,page:1,error:null};
 const theme=()=>({badge:"",border:""});
 return {...actionModules,
 "@/components/common/ContentManagementActions":{ContentManagementActions},
 "@/components/ReferenceContentPage":{ReferenceContentPage},
 "@/lib/supabase/session":{getSupabaseServerSession:async()=>({user})},
 "@/lib/contentPermissions":{canManageContent},
 "@/lib/referenceContent":{isReferenceContent:()=>true,contentRating:()=>"정보"},
 "@/lib/affiliateLinks":{merchandiseAffiliateLinks:{}},
 "@/lib/postMetadata":{postMetadata:()=>({}),searchTitle:x=>x},
 "@/lib/airports":{getAirportCode:()=>null},
 "@/lib/supabase/utils":{getYouTubeEmbedUrl:()=>null},
 "@/lib/travelDates":{formatTravelPeriod:()=>"2026.07.01"},
 "@/data/contentNeighbors":{getContentNeighbors:async()=>({previous:null,next:null}),getStaticContentIds:async()=>[]},
 "@/data/reviews":{getReview:async()=>item,getReviewsPage:async()=>page,typeTheme:theme,typeLabel:()=>"영화"},
 "@/data/merchandise":{getMerchandiseReview:async()=>item,getMerchandiseReviewsPage:async()=>page,categoryTheme:theme,categoryLabel:()=>"상품"},
 "@/data/restaurants":{getRestaurantsReview:async()=>item,getRestaurantsReviewsPage:async()=>page,categoryTheme:theme,categoryLabel:()=>"맛집"},
 "@/data/travel":{getTravel:async()=>item,getTravelGroup:async()=>[],sortTravelStops:items=>items,categoryTheme:theme,categoryLabel:()=>"여행",
   getTravelPostsPage:async()=>({...page,items:[{travel:item,placeCount:1,travelStart:"2026-07-01",travelEnd:"2026-07-01"}]})},
 "@/data/watchlist":{getWatchItemsPage:async()=>page,watchStatusLabel:()=>"대기",watchStatusTheme:()=>""},
 "next/navigation":{notFound:()=>{throw Error("not-found");},redirect:href=>{throw Object.assign(Error("redirect"),{href});}},
 };
}
const users=[null,{id:"other"},{id:"owner"},{id:"admin",admin:true}];
for(const kind of ["reviews","merchandise","restaurants","travel"]) {
 test(kind+": 공식 정보에서도 작성자·관리자만 수정·삭제 가능",async()=>{
  for(const user of users){
   const Page=load("src/app/"+kind+"/[id]/page.tsx",modules(user)).default;
   const html=renderToStaticMarkup(await Page({params:Promise.resolve({id:fixture.id})}));
   const allowed=canManageContent(user,fixture.authorId);
   assert.equal(html.includes('href="/'+kind+'/reference/edit"'),allowed);
   assert.equal(html.includes(">삭제</button>"),allowed);
   assert.match(html,/공식 정보/);assert.match(html,/https:\/\/example.com\/source/);
  }
 });
}
for(const [kind,path] of [["reviews","reviews"],["merchandise","merchandise"],["restaurants","restaurants/items"],["travel","travel/items"],["watchlist","watchlist/items"]]){
 test(kind+": 목록 관리 기능은 상세 링크 밖에 표시",async()=>{
  for(const user of users){
   const Page=load("src/app/"+path+"/page.tsx",modules(user)).default;
   const tree=await Page({searchParams:Promise.resolve({})});
   const html=renderToStaticMarkup(tree);
   const allowed=canManageContent(user,fixture.authorId);
   assert.equal(html.includes('href="/'+kind+'/reference/edit"'),allowed);
   assert.equal(html.includes(">삭제</button>"),allowed);
   // React 트리를 펼쳐 form과 관리 링크가 카드의 상세 링크 안에 들어가지 않는지 확인합니다.
   function check(node,insideLink=false){
     if(node==null||typeof node!=="object")return;
     if(Array.isArray(node)){for(const child of node)check(child,insideLink);return;}
     if(typeof node.type==="function"){check(node.type(node.props),insideLink);return;}
     if(insideLink)assert.ok(node.type!=="form"&&node.type!=="a","관리 요소가 링크 안에 중첩됨");
     check(node.props?.children,insideLink||node.type==="a");
   }
   check(tree);
  }
 });
}
test("여행 수정 화면은 저장된 국내/해외 유형을 유지하고 타인 접근을 차단",async()=>{
 for(const scope of ["domestic","overseas"]){
  const item={...fixture,scope};const deps=modules({id:"owner"},item);
  deps["@/lib/returnTo"]={loginHref:()=>"/login"};
  deps["@/components/travel/TravelForm"]={TravelForm:props=>React.createElement("div",{"data-scope":props.scope})};
  const Page=load("src/app/travel/[id]/edit/page.tsx",deps).default;
  assert.match(renderToStaticMarkup(await Page({params:Promise.resolve({id:item.id})})),new RegExp('data-scope="'+scope+'"'));
 }
 for(const user of [null,{id:"other"}]){
  const deps=modules(user);deps["@/lib/returnTo"]={loginHref:()=>"/login"};
  await assert.rejects(()=>load("src/app/travel/[id]/edit/page.tsx",deps).default({params:Promise.resolve({id:fixture.id})}),/redirect/);
 }
});
