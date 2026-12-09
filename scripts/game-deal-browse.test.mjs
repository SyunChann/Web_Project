import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";
const {filterGameDeals,mergeGameDeals,validGameDealPage}=loadDiscovery("src/lib/gameDealBrowse.ts");
const filters={query:"",minimumDiscount:0,maximumPrice:null,minimumReview:0,sort:"recommended"};
const list=[
  {id:"a",title:"Space Hero",salePrice:5,savings:75,reviewPercent:90,reviewCount:10},
  {id:"b",title:"Space Zero",salePrice:0,savings:100,reviewPercent:95,reviewCount:0},
  {id:"c",title:"Racing",salePrice:20,savings:50,reviewPercent:null,reviewCount:null},
  {id:"d",title:"SPACE Great",salePrice:10,savings:90,reviewPercent:90,reviewCount:100},
];
test("game filters combine case-insensitive titles, inclusive USD prices, discounts and genuine reviews",()=>{
  assert.deepEqual(Array.from(filterGameDeals(list,{...filters,query:"  sPaCe ",minimumDiscount:75,maximumPrice:10,minimumReview:90}),d=>d.id),["a","d"]);
  assert.deepEqual(Array.from(filterGameDeals(list,{...filters,maximumPrice:0}),d=>d.id),["b"]);
  assert.equal(filterGameDeals(list,{...filters,query:"missing"}).length,0);
  assert.equal(filterGameDeals(list,filters).length,4);
});
test("sorting preserves provider order by default, sorts numeric values, puts unknown reviews last and leaves input intact",()=>{
  assert.deepEqual(Array.from(filterGameDeals(list,{...filters,sort:"price"}),d=>d.id),["b","a","d","c"]);
  assert.deepEqual(Array.from(filterGameDeals(list,{...filters,sort:"discount"}),d=>d.id),["b","d","a","c"]);
  assert.deepEqual(Array.from(filterGameDeals(list,{...filters,sort:"review"}),d=>d.id),["d","a","b","c"]);
  assert.deepEqual(Array.from(filterGameDeals(list,filters),d=>d.id),["a","b","c","d"]);
  assert.deepEqual(list.map(d=>d.id),["a","b","c","d"]);
});
test("page merges retain visible deals and deduplicate overlapping or repeated provider results",()=>{
  const merged=mergeGameDeals(list,[list[0],{...list[0],id:"e"},{...list[0],id:"e"}]);
  assert.deepEqual(Array.from(merged,d=>d.id),["a","b","c","d","e"]);assert.equal(list.length,4);
  assert.equal(validGameDealPage(0),true);assert.equal(validGameDealPage(19),true);assert.equal(validGameDealPage("1"),false);assert.equal(validGameDealPage(20),false);
});
