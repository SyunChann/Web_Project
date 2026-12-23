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
      if(name==="next/image")return {default:()=>null};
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
 const page={items:[item],count:1,totalCount:1,page:1,error:null};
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
 "@/lib/restaurantMetadata":{restaurantListMetadata:()=>({}),restaurantScope:()=>"domestic"},
 "@/lib/travelDates":{formatTravelPeriod:()=>"2026.07.01"},
 "@/data/contentNeighbors":{getContentNeighbors:async()=>({previous:null,next:null}),getStaticContentIds:async()=>[]},
 "@/data/reviews":{getReview:async()=>item,getReviewsPage:async()=>page,typeTheme:theme,typeLabel:()=>"영화"},
 "@/data/merchandise":{getMerchandiseReview:async()=>item,getMerchandiseReviewsPage:async()=>page,categoryTheme:theme,categoryLabel:()=>"상품"},
 "@/data/restaurants":{getRestaurantsReview:async()=>item,getRestaurantsPage:async()=>page,categoryTheme:theme,categoryLabel:()=>"맛집"},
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
 test(kind+": 목록은 로그인 여부와 관계없이 상세 진입만 제공",async()=>{
  for(const user of users){
   const Page=load("src/app/"+path+"/page.tsx",modules(user)).default;
   const tree=await Page({searchParams:Promise.resolve({})});
   const html=renderToStaticMarkup(tree);
   assert.ok(html.includes('href="/'+kind+'/reference"'));
   assert.equal(html.includes('href="/'+kind+'/reference/edit"'),false);
   assert.equal(html.includes(">삭제</button>"),false);
   // 카드의 상세 링크 안에 다른 링크·폼을 중첩하지 않습니다.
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

test("술 목록은 작성자·관리자에게도 수정·삭제를 표시하지 않고 소유권을 추가 조회하지 않음",async()=>{
 const filters={q:"",category:"",kind:"",rating:"",tag:"",page:1};
 for(const user of [null,{id:"owner"},{id:"admin",admin:true}]){
  const deps=modules(user);let reads=0;
  deps["@/lib/libraryImages"]={libraryImage:()=>null};
  deps["@/components/drinks/Drinks.module.css"]={default:{}};
  deps["@/components/drinks/DeleteDrinkButton"]={DeleteDrinkButton:({id})=>React.createElement("button",{"data-delete-id":id},"삭제")};
  deps["@/lib/drinks"]={readDrinkFilters:()=>filters,drinkCategories:{whisky:"위스키"},drinkKinds:{review:"리뷰"},tasteTags:[]};
  deps["@/data/drinks"]={drinkPhotoUrl:x=>x,getDrinkPosts:async()=>({posts:["mine","foreign"].map(id=>({
   id,name:id,category:"whisky",kind:"review",image:null,rating:null,excerpt:"메모",tags:[],author_name:"작성자",created_at:"2026-12-01",
  })),count:2,error:null,filters})};
  deps["@/lib/supabase/session"]={getSupabaseServerSession:async()=>({user,supabase:{
   from:table=>{assert.equal(table,"drink_posts");reads++;const query={
    select:columns=>{assert.equal(columns,"id");return query;},
    eq:(column,id)=>{assert.equal(column,"author_id");assert.equal(id,user.id);return query;},
    in:async()=>({data:[{id:"mine"}],error:null}),
   };return query;},
  }})};
  const Page=load("src/app/drinks/page.tsx",deps).default;
  const tree=await Page({searchParams:Promise.resolve({})});
  function find(node){
   if(!node||typeof node!=="object")return null;
   if(Array.isArray(node))return node.map(find).find(Boolean);
   if(node.type?.name==="DrinkResults")return node;
   return find(node.props?.children);
  }
  const child=find(tree);assert.ok(child);
  const html=renderToStaticMarkup(await child.type(child.props));
  assert.equal(html.includes('href="/drinks/mine/edit"'),false);
  assert.equal(html.includes('href="/drinks/foreign/edit"'),false);
  assert.ok(html.includes('href="/drinks/mine"'));assert.ok(html.includes('href="/drinks/foreign"'));
  assert.equal(html.includes('data-delete-id='),false);
  assert.equal(reads,0);
 }
});

test("기대작 상세는 작성자·관리자에게 수정·삭제를 계속 제공",async()=>{
 for(const user of users){
  const deps=modules(user);
  deps["@/data/watchlist"]={...deps["@/data/watchlist"],getWatchItem:async()=>fixture};
  deps["@/components/watchlist/DeleteWatchlistButton"]={DeleteWatchlistButton:()=>React.createElement("button",{type:"button"},"삭제")};
  const Page=load("src/app/watchlist/[id]/page.tsx",deps).default;
  const html=renderToStaticMarkup(await Page({params:Promise.resolve({id:fixture.id})}));
  assert.equal(html.includes('href="/watchlist/reference/edit"'),canManageContent(user,fixture.authorId));
  assert.equal(html.includes(">삭제</button>"),canManageContent(user,fixture.authorId));
 }
});
test("술 상세는 기존 작성자 전용 수정·삭제 기능을 유지",async()=>{
 const post={id:"drink",author_id:"owner",name:"기록",category:"whisky",kind:"curious",rating:null,methods:[],tags:[],images:[],body:"메모",created_at:"2026-12-01"};
 for(const user of users){
  const deps=modules(user);
  deps["@/lib/libraryImages"]={libraryImage:()=>null};
  deps["@/components/drinks/Drinks.module.css"]={default:{}};
  deps["@/lib/drinks"]={drinkCategories:{whisky:"위스키"},drinkKinds:{curious:"궁금한 술"}};
  deps["@/data/drinks"]={getDrinkPost:async()=>({post,error:null}),drinkPhotoUrl:x=>x};
  deps["@/components/drinks/DeleteDrinkButton"]={DeleteDrinkButton:()=>React.createElement("button",{type:"button"},"삭제")};
  const Page=load("src/app/drinks/[id]/page.tsx",deps).default;
  const html=renderToStaticMarkup(await Page({params:Promise.resolve({id:post.id})}));
  const allowed=user?.id===post.author_id;
  assert.equal(html.includes('href="/drinks/drink/edit"'),allowed);
  assert.equal(html.includes(">삭제</button>"),allowed);
 }
});
