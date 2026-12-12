import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";
const weather=loadDiscovery("src/lib/japanWeather.ts");
const model=loadDiscovery("src/lib/japanObservation.ts",{"@/lib/japanWeather":weather});
const now=Date.parse("2026-12-07T07:20:00Z"), city=weather.japanCities[0];
const payload=(overrides={})=>({"20261207161000":{minTemp:[0,0],maxTemp:[14.2,0],temp:[13,0],minTempTime:{hour:21,minute:0},maxTempTime:{hour:5,minute:10},...overrides}});
test("observations use official daily extremes instead of three-hour samples and preserve zero",()=>{
  const r=model.parseJapanObservation(payload(),city,now);
  assert.equal(r.low,0);assert.equal(r.high,14.2);assert.equal(r.date,"2026-12-07");assert.equal(r.station,city.station);
  assert.ok(r.observedAt.endsWith("+09:00"));assert.equal(model.currentObservation(r,now),true);
});
test("invalid quality, missing and non-numeric values are never converted to zero",()=>{
  const r=model.parseJapanObservation(payload({minTemp:[9,8]}),city,now);assert.equal(r.low,null);assert.equal(r.high,14.2);
  for(const value of [undefined,[null,0],["2",0],[99,0],[2,1],[2,8]]){
    assert.throws(()=>model.parseJapanObservation(payload({minTemp:value,maxTemp:value}),city,now));
  }
  assert.throws(()=>model.parseJapanObservation(payload({minTemp:[20,0],maxTemp:[10,0]}),city,now));
});
test("midnight closing rows, previous-day observations and stale readings are rejected",()=>{
  const midnight=Date.parse("2026-12-07T15:05:00Z");
  assert.throws(()=>model.parseJapanObservation({"20261208000000":{minTemp:[0,0],maxTemp:[14,0]}},city,midnight));
  assert.throws(()=>model.parseJapanObservation(payload(),city,now+3600000));
  assert.throws(()=>model.parseJapanObservation(payload(),city,now+86400000));
  const r=model.parseJapanObservation(payload(),city,now);
  assert.equal(model.currentObservation(r,now+3600000),false);
  assert.equal(model.observationBucket("2026-12-07T23:50:00+09:00",midnight),null);
});
test("JST bucket selection and UTC extreme times cannot leak yesterday's daily extremes",()=>{
  assert.equal(model.observationBucket("2026-12-07T16:10:00+09:00",now),"20261207_15");
  assert.equal(model.observationBucket("not-time",now),null);
  assert.equal(model.observationBucket("2026-12-07T17:00:00+09:00",now),null);
  const r=model.parseJapanObservation(payload({minTempTime:{hour:9,minute:0}}),city,now);
  assert.equal(r.low,null);assert.equal(r.high,14.2);
});
test("only future rows never yield observations for the present",()=>{
  assert.throws(()=>model.parseJapanObservation({"20261207170000":{minTemp:[1,0],maxTemp:[15,0]}},city,now));
});
function dataHarness({outage=false}={}){
  const calls=[];
  const clock=new Date().toISOString(), bucket=model.observationBucket(clock);
  const local=new Date(Date.now()+9*3600000).toISOString().replace(/[-:T]/g,"").slice(0,14);
  const globals={fetch:async(url,init)=>{calls.push({url,init});if(outage)throw Error("private");return {ok:true,text:async()=>clock,json:async()=>({[local]:{minTemp:[0,0],maxTemp:[10,0]}})};}};
  const upstream=loadDiscovery("src/lib/upstreamRequest.ts",{},globals);
  const api=loadDiscovery("src/data/japanObservation.ts",{
    react:{cache:fn=>fn},"next/cache":{unstable_cache:fn=>fn},"@/lib/japanWeather":weather,"@/lib/japanObservation":model,"@/lib/upstreamRequest":upstream,
  },globals);
  return {api,calls,bucket};
}
test("observation requests are restricted to registered cities and upstream failures remain isolated",async()=>{
  const h=dataHarness({outage:true});assert.equal(await h.api.getJapanObservation("../../other"),null);assert.equal(h.calls.length,0);
  assert.equal(await h.api.getJapanObservation("tokyo"),null);assert.equal(h.calls.length,1);
  assert.equal(new URL(h.calls[0].url).hostname,"www.jma.go.jp");assert.ok(h.calls[0].init.signal);
});

test("city rainfall preserves a dry reading and ignores invalid measurements",()=>{
  for(const [rain,expected] of [[[0,0],0],[[2.5,0],2.5],[[2.5,8],null],[[-1,0],null],[["0",0],null],[undefined,null]]){
    assert.equal(model.parseJapanObservation(payload({precipitation10m:rain}),city,now).rain10m,expected);
  }
});

test("Fukuoka map uses current rainfall first and reports unavailable weather without caching",async()=>{
  const issuedAt="2026-12-07T05:00:00Z",observedAt="2026-12-07T07:00:00Z";
  for(const [rain,code,expected] of [[0,"300","cloud"],[1,"100","rain"],[0,"100","clear"],
    [null,"300","rain"],[null,"200","cloud"],[null,"100","clear"],[2,null,"rain"],[null,null,null]]){
    const {GET}=loadDiscovery("src/app/api/fukuoka/weather/route.ts",{
      "@/data/japanObservation":{getJapanObservation:async slug=>{
        assert.equal(slug,"fukuoka");return rain===null?null:{rain10m:rain,observedAt};
      }},
      "@/data/discovery":{getJapanWeather:async slug=>{
        assert.equal(slug,"fukuoka");
        return code?{state:"ready",data:{issuedAt,days:[{date:"2026-12-08",code:"300"},{date:"2026-12-07",code}]}}:{state:"unavailable"};
      }},
      "@/lib/japanWeather":{japanDate:()=>"2026-12-07"},
    },{Response});
    const response=await GET(),data=await response.json();
    assert.equal(response.status,expected?200:503);
    assert.equal(data.condition,expected);
    if(expected){
      assert.equal(data.rain10m,rain);
      assert.equal(data.observedAt,rain===null?null:observedAt);
    }else assert.equal(response.headers.get("Cache-Control"),"no-store");
  }
});
