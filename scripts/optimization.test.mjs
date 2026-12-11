import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import {execFileSync} from "node:child_process";import {loadDiscovery} from "./helpers/discovery.mjs";
test("ten repeated public-photo and home-rate reads respect their operation budgets without reusing expired signed URLs",()=>{
 const result=JSON.parse(execFileSync(process.execPath,["scripts/measure-operation-counts.mjs"],{encoding:"utf8"}));
 assert.equal(result.author.profileReads,1);assert.equal(result.author.signCalls,1);assert.equal(result.author.signCallsAfterIdle,1);
 assert.equal(result.homeRates.coldUpstreamRequests,2);assert.equal(result.homeRates.fetchInvocations,2);assert.equal(result.homeRates.maxConcurrent,2);
});
test("neighbor navigation reads one bounded RPC response without requesting any review bodies",async()=>{
 const calls=[];const raw={id:"older",title:"Older",created_at:"2026-11-01",thumbnail:"",type:"game",rating:4};
 const {getContentNeighbors}=loadDiscovery("src/data/contentNeighbors.ts",{"next/cache":{unstable_cache:fn=>fn},"@/lib/supabase/public":{createSupabasePublicClient:()=>({rpc:async(name,args)=>{calls.push([name,args]);return{data:{previous:raw,next:null}};}})},"@/lib/restaurantPhotos":{storedRestaurantPhoto:value=>value}});
 const result=await getContentNeighbors("reviews","current");assert.equal(calls.length,1);assert.equal(calls[0][0],"archive_neighbors_v1");assert.equal(result.previous.id,"older");assert.equal(result.next,undefined);assert.equal("review" in result.previous,false);
});
test("plain thumbnails and place selection cannot start Google photo requests",()=>{
 const thumbnail=fs.readFileSync("src/components/ThumbnailImage.tsx","utf8");
 assert.doesNotMatch(thumbnail,/googleMaps|loadGoogleMapsLibrary|IntersectionObserver|fetchFields|getURI/);
 const search=fs.readFileSync("src/components/PlaceSearch.tsx","utf8");
 assert.doesNotMatch(search,/"photos"|\\.getURI\\(/);
});
