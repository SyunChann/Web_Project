import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import test from "node:test";

const window={};
for(const file of ["roads","transfers","shopLife"]){
 runInNewContext(readFileSync("public/momochi/"+file+".js","utf8"),{window});
}
const network=window.fukuokaTraffic;
function actor(destination,stage,x,z){
 return {id:81000,x,z,y:3.98,a:0,speed:1.4,delay:0,walked:0,destination,stage,role:"luggage"};
}
test("a queue only boards a stopped vehicle with enough dwell time remaining",()=>{
 const transfers=window.createFukuokaTransfers(network),p=actor("bus","queue",747,292);
 transfers.actors.push(p);
 const bus={x:754,z:292,a:0,stop:0,waiting:false,phase:0};
 transfers.step(.1,13,{buses:[bus]});assert.equal(p.stage,"queue");
 bus.waiting=true;bus.phase=.8;
 transfers.step(.1,13,{buses:[bus]});assert.equal(p.stage,"queue");
 bus.phase=.1;
 transfers.step(.1,13,{buses:[bus]});assert.equal(p.stage,"board");
 assert.ok(p.points.at(-1)[0]>752&&p.points.at(-1)[0]<753);
 for(let i=0;i<60;i++)transfers.step(.1,13,{buses:[bus]});
 assert.equal(transfers.actors.length,0);
});
test("the taxi crossing waits for the stationary part of the signal cycle",()=>{
 const transfers=window.createFukuokaTransfers(network),p=actor("taxi","crossWait",761.7,487);
 transfers.actors.push(p);
 const taxis=[{x:754,z:474,a:0,waiting:true,phase:.1}];
 transfers.step(.1,13,{taxis,taxiPhase:20});
 assert.equal(p.stage,"crossWait");
 transfers.step(.1,13,{taxis,taxiPhase:.2});
 assert.equal(p.stage,"cross");assert.equal(transfers.holds.taxi,true);
 for(let i=0;i<110;i++)transfers.step(.1,13,{taxis,taxiPhase:.3+i*.1});
 assert.ok(p.x<=747.1&&p.stage!=="cross","passenger must clear the lane before the rank advances at 12 seconds");
});
test("one arriving train creates one cohort and its stairs descend continuously to the concourse",()=>{
 const transfers=window.createFukuokaTransfers(network);
 const train={x:977,waiting:true,arrived:2,trip:1};
 transfers.step(0,13,{train});assert.equal(transfers.actors.length,3);
 const ids=transfers.actors.map(p=>p.id),last=new Map();let descended=false,gate=false;
 for(let i=0;i<1500;i++){
  transfers.step(.2,13,{train});
  for(const p of transfers.actors){
   assert.ok(ids.includes(p.id)&&Number.isFinite(p.x+p.y+p.z+p.a));
   const previous=last.get(p.id);
   if(previous)assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)<.7);
   if(p.y>4.1&&p.y<15.05){
    descended=true;assert.ok(p.z>=274&&p.z<=300);assert.equal(p.x,985);
   }
   if(p.x<790)gate=true;
   last.set(p.id,{...p});
  }
 }
 assert.ok(descended&&gate);assert.ok(transfers.actors.length<=3);
});
const isOpen=(kind,hour)=>kind==="market"||hour>=10&&hour<23;
test("shop visits stay separated, retain identities while paused, and use the doorway",()=>{
 for(const market of [true,false])for(const side of [-1,1]){
  const venue={id:0,x:0,z:0,y:2.15,w:13,side,market,grill:!market,hours:market?"market":"diner"};
  const life=window.createFukuokaShopLife([venue]),roles=new Set(),last=new Map();
  for(let t=0;t<200;t+=.2){
   const activity=life.step(t,12,()=>true,isOpen),guests=activity.people.filter(p=>p.id%12<2);
   if(guests.length===2)assert.ok(Math.hypot(guests[0].x-guests[1].x,guests[0].z-guests[1].z)>.5);
   for(const p of activity.people){
    roles.add(p.role);assert.ok(Number.isFinite(p.x+p.y+p.z+p.a));
    const previous=last.get(p.id);
    if(previous&&t-previous.t<.3)assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y,p.z-previous.z)<.4);
    last.set(p.id,{...p,t});
   }
   for(const p of guests)if(p.z*side>2.96&&p.z*side<3.2)assert.ok(Math.abs(p.x)<.01);
  }
  assert.ok(roles.has(market?"pay":"eat")&&roles.has("delivery")&&roles.has("handoff"));
  const before=JSON.stringify(life.step(35,12,()=>true,isOpen));
  assert.equal(JSON.stringify(life.step(35,12,()=>true,isOpen)),before);
 }
});
test("restaurant preparation and cleanup appear around opening hours, without overnight smoke",()=>{
 const life=window.createFukuokaShopLife([{id:0,x:0,z:0,y:2.15,w:13,side:1,market:false,grill:true,hours:"diner"}]);
 assert.ok(life.step(0,9.9,()=>true,isOpen).people.some(p=>p.role==="prepare"));
 assert.ok(life.step(0,23.1,()=>true,isOpen).people.some(p=>p.role==="clean"));
 const closed=life.step(0,4,()=>true,isOpen);
 assert.equal(closed.people.length,0);assert.equal(closed.smoke.length,0);
 assert.ok(life.step(0,12,()=>true,isOpen).smoke.length>0);
 assert.equal(life.step(0,12,()=>false,isOpen).people.length,0);
});
