import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";
const games = loadDiscovery("src/lib/gameDeals.ts"), weather = loadDiscovery("src/lib/japanWeather.ts");
const browse = loadDiscovery("src/lib/gameDealBrowse.ts");
const now = Date.parse("2026-12-07T06:00:00Z"), city = weather.japanCities[0];
const deal = (overrides = {}) => ({ storeID: "1", title: "Game", dealID: "abcdef%2Fghi%3D", salePrice: "0.00", normalPrice: "20.00", thumb: "https://shared.akamai.steamstatic.com/a.jpg", steamAppID: "12345", steamRatingPercent: "90", steamRatingCount: "100", ...overrides });
function forecast() { return [
  { reportDatetime: "2026-12-07T05:00:00+09:00", timeSeries: [
    { timeDefines: ["2026-12-07T05:00:00+09:00","2026-12-08T00:00:00+09:00"], areas: [{ area: { code: city.area }, weatherCodes: ["101","200"], weathers: ["晴れ 時々 くもり", "くもり"] }] },
    { timeDefines: ["2026-12-07T12:00:00+09:00","2026-12-07T18:00:00+09:00"], areas: [{ area: { code: city.area }, pops: ["","20"] }] },
    { timeDefines: ["2026-12-07T00:00:00+09:00","2026-12-07T09:00:00+09:00","2026-12-08T00:00:00+09:00","2026-12-08T09:00:00+09:00"], areas: [{ area: { code: city.station }, temps: ["7","7","2","9"] }] },
  ] },
  { timeSeries: [
    { timeDefines: ["2026-12-08T00:00:00+09:00","2026-12-09T00:00:00+09:00"], areas: [{ area: { code: city.area }, weatherCodes: ["200","300"], pops: ["40","60"], reliabilities: ["","B"] }] },
    { timeDefines: ["2026-12-08T00:00:00+09:00","2026-12-09T00:00:00+09:00"], areas: [{ area: { code: city.station }, tempsMin: ["3",""], tempsMax: ["9","11"] }] },
  ] },
]; }
test("Steam deals validate prices, deduplicate canonical IDs and retain zero-price offers", () => {
  const parsed = games.parseGameDeals([deal(),deal(),deal({storeID:"2"}),deal({dealID:"secondDeal",salePrice:"bad"}),deal({dealID:"thirdDeal",salePrice:"30"})]);
  assert.equal(parsed.length,1); assert.equal(parsed[0].salePrice,0); assert.equal(parsed[0].savings,100); assert.equal(parsed[0].steamAppId,"12345");
  assert.throws(()=>games.parseGameDeals({error:"bad"})); assert.throws(()=>games.parseGameDeals([null]));
  assert.equal(games.parseGameDeals([]).length,0);
  assert.equal(games.usd(9.99),"$9.99");
});
test("deal IDs are decoded once; redirect targets cannot escape CheapShark and image URLs reject unapproved origins",()=>{
  const id = games.normalizeDealId("abcdef%2Fghi%3D"); assert.equal(id,"abcdef/ghi=");
  assert.equal(games.gameDealPath(id),"/game-deals/abcdef%2Fghi%3D");
  const url = new URL(games.gameDealPurchaseUrl(id)); assert.equal(url.origin,"https://www.cheapshark.com"); assert.equal(url.searchParams.get("dealID"),id);
  for(const bad of ["https://evil.test","../secret","bad%ZZ","x".repeat(601)]) assert.equal(games.normalizeDealId(bad),null);
  for(const bad of ["javascript:alert(1)","http://steamstatic.com/a.jpg","https://steamstatic.com.evil.test/a.jpg","https://user:pass@steamstatic.com/a.jpg","https://evil.test/a.jpg"]) assert.equal(games.gameImage(bad),null);
});
test("deal detail preserves USD prices and unknown historical values",()=>{
  const d = games.parseGameDealDetail({gameInfo:{...deal(), name:"Detail", retailPrice:"20.00", salePrice:"9.99"}, cheapestPrice:{price:"0.00",date:1700000000}},"abcdefghi");
  assert.equal(d.deal.title,"Detail"); assert.equal(d.lowestPrice,0); assert.ok(d.lowestAt.endsWith("Z"));
  const unknown = games.parseGameDealDetail({gameInfo:{...deal(),name:"Detail",retailPrice:"20"}},"abcdefghi"); assert.equal(unknown.lowestPrice,null); assert.equal(unknown.lowestAt,null);
});
test("JMA forecasts join weather, rainfall and station temperatures by Japan date rather than array index",()=>{
  const parsed=weather.parseJapanForecast(forecast(),city,now);
  assert.deepEqual(Array.from(parsed.days,d=>d.date),["2026-12-07","2026-12-08","2026-12-09"]);
  assert.equal(parsed.days[0].low,null); assert.equal(parsed.days[0].high,7); assert.equal(parsed.days[0].rain,20);
  assert.equal(parsed.days[1].low,3); assert.equal(parsed.days[1].high,9); assert.equal(parsed.days[2].low,null); assert.equal(parsed.days[2].rain,60);
  assert.equal(weather.weatherLabel(parsed.days[0].code),"맑고 가끔 구름"); assert.equal(weather.weatherLabel("199"),"상세 예보 확인");
  assert.equal(weather.temperature(null),"—");
});
test("JMA parsing never substitutes other regions or fabricates missing temperatures and rain",()=>{
  const raw=forecast();
  for(const block of raw)for(const series of block.timeSeries)for(const area of series.areas)if(area.area.code===city.station)area.area.code="other-station";
  const parsed=weather.parseJapanForecast(raw,city,now); assert.ok(parsed.days.every(d=>d.low===null&&d.high===null));
  assert.throws(()=>weather.parseJapanForecast(raw,weather.japanCities[1],now));
  assert.throws(()=>weather.parseJapanForecast([{reportDatetime:"tomorrow"}],city,now));
  assert.equal(weather.findJapanCity("../../secret"),null);
  assert.equal(weather.japanDate("2026-12-06T16:00:00Z"),"2026-12-07");
});
function harness({status=200,body,timeout=false}={}) {
  const calls=[], caches=[];
  const globals={fetch:async(url,init)=>{calls.push({url,init});if(timeout){const e=Error("private-data");e.name="TimeoutError";throw e;}return {ok:status>=200&&status<300,status,json:async()=>body??[deal()]};}};
  const upstream=loadDiscovery("src/lib/upstreamRequest.ts",{},globals);
  const api=loadDiscovery("src/data/discovery.ts",{
    "@/lib/upstreamRequest":upstream,
    "@/lib/gameDealBrowse":browse, "@/lib/gameDeals":games, "@/lib/japanWeather":weather,
    "next/cache":{unstable_cache:(fn,key,options)=>{caches.push({key,options});return fn;}},
  },globals);
  return {api,calls,caches};
}
test("discovery reads are bounded, cached and never fetch arbitrary cities or invalid deal IDs",async()=>{
  const h=harness(); assert.equal((await h.api.getGameDeals()).state,"ready"); assert.equal(h.calls.length,1);
  const url=new URL(h.calls[0].url); assert.equal(url.origin,"https://www.cheapshark.com"); assert.equal(url.searchParams.get("storeID"),"1"); assert.equal(url.searchParams.get("pageSize"),"60");
  assert.ok(h.caches.every(c=>c.options.revalidate===900)); assert.ok(h.calls[0].init.signal); assert.match(h.calls[0].init.headers["User-Agent"],/SyunArchive/);
  await h.api.getGameDeal("bad%ZZ"); await h.api.getJapanWeather("evil"); assert.equal(h.calls.length,1);
});
test("upstream failures and invalid payloads stay explicit; no provider errors reach the view",async()=>{
  for(const options of [{status:429},{timeout:true},{body:{error:"private-data"}}]){
    const h=harness(options), r=await h.api.getGameDeals(); assert.equal(r.state,"unavailable"); assert.equal(r.data,null); assert.ok(!JSON.stringify(r).includes("private-data"));
  }
});

test("weekly JMA region codes can differ from short-range city regions",()=>{
  const raw=forecast(), target=weather.japanCities[2];
  raw.forEach((block,index)=>block.timeSeries.forEach(series=>series.areas.forEach(area=>{
    if(area.area.code===city.area)area.area.code=index===0?target.area:target.weeklyArea;
    if(area.area.code===city.station)area.area.code=target.station;
  })));
  const parsed=weather.parseJapanForecast(raw,target,now);
  assert.equal(parsed.days.at(-1).date,"2026-12-09");
  assert.equal(parsed.days.at(-1).code,"300");
  assert.equal(parsed.days.at(-1).high,11);
});

test("Steam pages are bounded, fixed to 60 and page metadata uses provider count",async()=>{
  for(const page of [-1,20,1.5,"1",null,NaN,{},Infinity]){
    const h=harness();assert.equal((await h.api.getGameDealsPage(page)).state,"unavailable");assert.equal(h.calls.length,0);
  }
  const raw=Array.from({length:60},(_,i)=>deal({dealID:"deal_page_"+i}));
  const h=harness({body:raw}), result=await h.api.getGameDealsPage(1);
  assert.equal(result.state,"ready");assert.equal(result.data.deals.length,60);assert.equal(result.data.nextPage,2);
  const url=new URL(h.calls[0].url);assert.equal(url.searchParams.get("pageNumber"),"1");assert.equal(url.searchParams.get("pageSize"),"60");
  const last=await harness({body:raw}).api.getGameDealsPage(19);assert.equal(last.data.nextPage,null);
  const sparse=await harness({body:[deal()]}).api.getGameDealsPage(0);assert.equal(sparse.data.hasMore,false);assert.equal(sparse.data.nextPage,null);
  const empty=await harness({body:[]}).api.getGameDealsPage(0);assert.equal(empty.data.deals.length,0);assert.equal(empty.data.hasMore,false);
});
test("a partially invalid full provider page still permits more results",async()=>{
  const raw=Array.from({length:60},(_,i)=>deal({dealID:"deal_page_"+i}));raw[0]={bad:true};
  const result=await harness({body:raw}).api.getGameDealsPage(0);
  assert.equal(result.data.deals.length,59);assert.equal(result.data.nextPage,1);
});
test("Steam KRW specials convert minor units and reject non-KRW or invalid items",()=>{
  const item=(overrides={})=>({id:1623730,name:"Palworld",discounted:true,discount_percent:30,original_price:3200000,final_price:2240000,currency:"KRW",large_capsule_image:"https://shared.akamai.steamstatic.com/a.jpg",discount_expiration:1797530400,...overrides});
  const parsed=games.parseSteamKrwSpecials({specials:{id:"cat_specials",items:[item(),item(),item({id:1,currency:"USD"}),item({id:2,final_price:3200000}),item({id:3,discount_percent:0})]}});
  assert.equal(parsed.length,1);assert.equal(parsed[0].salePriceKrw,22400);assert.equal(parsed[0].normalPriceKrw,32000);assert.equal(parsed[0].savings,30);
  assert.equal(games.krw(22400),"₩22,400");
  assert.equal(games.steamStoreUrl("1623730"),"https://store.steampowered.com/app/1623730/?cc=kr");
  assert.equal(games.steamStoreUrl("../evil"),null);
  assert.throws(()=>games.parseSteamKrwSpecials({specials:{id:"other",items:[]}}));
  assert.equal(games.parseSteamKrwSpecials({specials:{id:"cat_specials",items:[]}}).length,0);
});
