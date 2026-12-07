import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";
const read = response => response.json();
const ok = body => ({ok:true,status:200,json:async()=>body});
test("simultaneous reads share one upstream request and parsed result",async()=>{
  let release, calls=0;
  const api=loadDiscovery("src/lib/upstreamRequest.ts",{}, {fetch:()=>{calls++;return new Promise(resolve=>{release=resolve;});}});
  const first=api.requestUpstream("https://example.test/a",read), second=api.requestUpstream("https://example.test/a",read);
  assert.equal(calls,1); assert.equal(first,second);
  release(ok({count:3}));
  assert.equal((await first).count,3); assert.equal(await first,await second);
});
test("a failed city does not block another city; failures briefly back off and then recover",async()=>{
  let epoch=100000,calls=0,recovered=false;
  class Clock extends Date { static now(){return epoch;} }
  const api=loadDiscovery("src/lib/upstreamRequest.ts",{}, {Date:Clock,fetch:async url=>{calls++;if(url.endsWith("/bad")&&!recovered)throw Error("secret");return ok({ready:true});}});
  await assert.rejects(api.requestUpstream("https://example.test/bad",read),e=>e.reason==="network"&&!e.message.includes("secret"));
  await assert.rejects(api.requestUpstream("https://example.test/bad",read));assert.equal(calls,1);
  assert.equal((await api.requestUpstream("https://example.test/good",read)).ready,true);assert.equal(calls,2);
  epoch+=15001;recovered=true;
  assert.equal((await api.requestUpstream("https://example.test/bad",read)).ready,true);assert.equal(calls,3);
});
test("malformed payloads back off, and successful results are left to Next's persistent cache",async()=>{
  let calls=0;
  const api=loadDiscovery("src/lib/upstreamRequest.ts",{}, {fetch:async()=>{calls++;return ok(null);}});
  const invalid=async()=>{throw Error("private provider payload");};
  await assert.rejects(api.requestUpstream("https://example.test/invalid",invalid),e=>e.reason==="invalid-response");
  await assert.rejects(api.requestUpstream("https://example.test/invalid",invalid));assert.equal(calls,1);
  await api.requestUpstream("https://example.test/ok",read);await api.requestUpstream("https://example.test/ok",read);assert.equal(calls,3);
});
test("429 Retry-After is honored within a bounded 15–60 second interval",async()=>{
  for(const [header,expected] of [["3",15000],["45",45000],["99999",60000],["invalid",15000]]){
    let calls=0;
    const api=loadDiscovery("src/lib/upstreamRequest.ts",{}, {fetch:async()=>{calls++;return {ok:false,status:429,headers:{get:()=>header}};}});
    await assert.rejects(api.requestUpstream("https://example.test/a",read),e=>e.reason==="rate-limit"&&e.retryMs===expected);
    await assert.rejects(api.requestUpstream("https://example.test/a",read));assert.equal(calls,1);
  }
});
test("in-flight capacity is bounded while an existing request can still be shared",async()=>{
  let calls=0;const releases=[];
  const api=loadDiscovery("src/lib/upstreamRequest.ts",{}, {fetch:()=>{calls++;return new Promise(resolve=>releases.push(resolve));}});
  const active=Array.from({length:128},(_,i)=>api.requestUpstream("https://example.test/"+i,read));
  assert.equal(api.requestUpstream("https://example.test/0",read),active[0]);
  await assert.rejects(api.requestUpstream("https://example.test/extra",read),e=>e.reason==="rate-limit");assert.equal(calls,128);
  releases.forEach(resolve=>resolve(ok({})));await Promise.all(active);
});
