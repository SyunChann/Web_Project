import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";

const model=loadDiscovery("src/lib/homeMagazine.ts");
const entry=(id,group="content",image="/library-images/a.webp")=>({id,group,image,title:id,href:"/reviews/"+id,label:group,rating:null,detail:"",createdAt:"2000-01-01T00:00:00Z"});
test("whole-archive discovery can feature old records and different visits choose different candidates",()=>{
 const pool=[entry("old-a"),entry("no-photo","recipes",null),entry("old-b","travel")];
 assert.equal(model.featuredHomeEntry(pool,null,0).id,"old-a");
 assert.equal(model.featuredHomeEntry(pool,null,0.99).id,"old-b");
 assert.equal(model.featuredHomeEntry(pool,entry("pinned","restaurants"),0.99).id,"pinned");
 assert.equal(model.featuredHomeEntry(pool,entry("removed-photo","restaurants",null),0.99).id,"old-b");
 assert.equal(model.featuredHomeEntry([pool[1]],null,0.99),null);
});
test("seeded category picks remain stable during hydration and exclude featured/recent records",()=>{
 const pool=[entry("recent"),entry("old-a"),entry("old-b"),entry("food-a","restaurants"),entry("food-b","restaurants"),entry("trip","travel")];
 const first=model.exploreHomeEntries(pool,["recent","food-a"],0);
 const another=model.exploreHomeEntries(pool,["recent","food-a"],0.99);
 assert.equal(first.find(x=>x.value==="content").entry.id,"old-a");
 assert.equal(another.find(x=>x.value==="content").entry.id,"old-b");
 assert.equal(another.find(x=>x.value==="restaurants").entry.id,"food-b");
 assert.deepEqual(JSON.parse(JSON.stringify(another)),JSON.parse(JSON.stringify(model.exploreHomeEntries(pool,["recent","food-a"],0.99))));
 assert.ok(another.every(x=>!["recent","food-a"].includes(x.entry?.id)));
 const recent=[entry("latest"),entry("second"),entry("third")];
 assert.deepEqual(Array.from(model.recentHomeEntries(recent,"old-a"),x=>x.id),["latest","second","third"]);
});
test("random candidate metadata is bounded, cached by source tags and fails without breaking recent records",async()=>{
 const caches=[],calls=[];
 let failed=false;
 const data=loadDiscovery("src/data/homeDiscovery.ts",{
 "next/cache":{unstable_cache:(work,key,options)=>{caches.push(options);return work;}},
 "@/lib/supabase/public":{createSupabasePublicClient:()=>({rpc:(name)=>{calls.push(name);return {abortSignal:async()=>failed?{error:{}}:{data:[{source:"reviews",record:{id:"old"}},{source:"unsupported",record:{id:"bad"}}]}};}})},
 "@/data/homeFeed":{homeDiscoveryEntry:(source,row)=>source==="reviews"?entry(row.id):null},
 });
 assert.equal((await data.getHomeDiscovery())[0].id,"old");
 const selection=await data.getHomeDiscoverySelection();
 assert.equal(selection.entries[0].id,"old");assert.ok(selection.seed>=0 && selection.seed<1);
 assert.equal(calls[0],"home_discovery_pool_v1");
 assert.equal(caches[0].revalidate,60);
 assert.deepEqual(Array.from(caches[0].tags).sort(),["drinks","merchandise-reviews","restaurants","reviews","travel","watchlist"]);
 failed=true;assert.equal((await data.getHomeDiscovery()).length,0);
});
