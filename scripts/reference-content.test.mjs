import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";
const {isReferenceContent,contentRating}=loadDiscovery("src/lib/referenceContent.ts");
test("source records omit personal scores while genuine zero-star reviews remain zero",()=>{
 assert.equal(isReferenceContent({id:"demo-20261211-hades"}),true);assert.equal(contentRating({id:"demo-20261211-hades",rating:0}),"정보");
 assert.equal(isReferenceContent({id:"genuine-review"}),false);assert.equal(contentRating({id:"genuine-review",rating:0}),0);assert.equal(contentRating({id:"genuine-review",rating:4.5}),4.5);
});
