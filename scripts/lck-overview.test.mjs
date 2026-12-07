import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";
const { summarizeDraft }=loadDiscovery("src/lib/lckOverview.ts");
test("draft overview aggregates both sides without sending game records to the client",()=>{
  const side=(team,won,picks,bans)=>({team,won,picks,bans});
  const result=summarizeDraft([
    {patch:"1",blue:side("A",true,["Ahri"],["Azir"]),red:side("B",false,["Jinx"],["Ahri"])},
    {patch:"2",blue:side("B",true,["Azir"],["Ahri"]),red:side("A",false,["Jinx"],["Azir"])},
  ]);
  assert.equal(result.gameCount,2);assert.equal(result.patchCount,2);assert.equal(result.teamCount,2);assert.equal(result.topTeam,"A");
  assert.deepEqual(Array.from(result.champions,row=>[row.name,row.picks,row.bans]),[["Ahri",1,2],["Azir",1,2],["Jinx",2,0]]);
  assert.equal("games" in result,false);
});
test("empty overview is explicit and the ranking is limited to five champions",()=>{
  const empty=summarizeDraft([]);assert.equal(empty.gameCount,0);assert.equal(empty.topTeam,"—");assert.equal(empty.champions.length,0);
  assert.equal(summarizeDraft([{patch:"1",blue:{team:"A",won:true,picks:["A","B","C","D","E"],bans:["F","G"]},red:{team:"B",won:false,picks:[],bans:[]}}]).champions.length,5);
});
