import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";
const {isReferenceContent,contentRating}=loadDiscovery("src/lib/referenceContent.ts");
test("source records omit personal scores while genuine zero-star reviews remain zero",()=>{
 assert.equal(isReferenceContent({id:"demo-20261211-hades"}),true);assert.equal(contentRating({id:"demo-20261211-hades",rating:0}),"정보");
 assert.equal(isReferenceContent({id:"genuine-review"}),false);assert.equal(contentRating({id:"genuine-review",rating:0}),0);assert.equal(contentRating({id:"genuine-review",rating:4.5}),4.5);
});

test("curated content provenance covers all 35 records with genuine source URLs",async()=>{
 const fs=await import("node:fs");
 const sources=JSON.parse(fs.readFileSync("data/reference-content-sources.json","utf8"));
 assert.equal(sources.length,35);assert.equal(new Set(sources.map(row=>row.id)).size,35);
 for(const row of sources){assert.ok(isReferenceContent(row));assert.equal(new URL(row.url).protocol,"https:");assert.ok(row.sourceTitle);}
});
