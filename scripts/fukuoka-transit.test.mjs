import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const context={window:{},console:{warn(){}}};
for(const file of ["three.min.js","roads.js","transfers.js","transit.js"]){
  runInNewContext(readFileSync("public/momochi/"+file,"utf8"),context);
}
const T=context.THREE;

for(const city of [true,false]){
  test((city?"Hakata":"Momochi")+" services stop, move and fit their rendering buffers",()=>{
    const scene=new T.Scene();
    const transit=context.window.createFukuokaTransit({
      T,scene,city,
      streets:city?[-672,-447,-321,-64,227,610,757]:[-321,105,299,545,761],
      roads:city?[-1020,-815,-616,334,522,697,1059]:[-1000,-800,-645,-302,-110,72,290,718,952],
      naka:z=>-245+.48*z+30*Math.sin(z/145),
      clamp:(n,l,r)=>Math.max(l,Math.min(n,r)),
      upload(mesh){
        assert.ok(mesh.count<=mesh.instanceMatrix.count);
        assert.ok(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite));
      }
    });
    const stops=new Set(),moving=new Set();
    let heldAtExit=false;
    const view={x:0,z:0,range:1500};
    for(let i=0;i<210;i++){
      transit.step(2,i%24,true,view);
      for(const [key,p] of Object.entries(transit.targets)){
        assert.ok(Number.isFinite(p.x+p.z+p.a));
        if(p.waiting)stops.add(key+(p.stop??""));
        else moving.add(key);
      }
      if(city){
        const {rails,exitLine,bays}=context.window.fukuokaTraffic;
        for(const [name,index] of [["train",rails.express],["local",rails.local]]){
          const service=transit.targets[name];
          assert.equal(service.x,rails.first+rails.spacing*index);
          if(service.waiting)assert.equal(service.z,rails.center);
        }
        const bus=transit.targets.bus;
        if(bus.held&&Math.abs(bus.z-bays[0].outlet)<.2){
          assert.ok(bus.x-6.5>exitLine&&bus.x-6.5<exitLine+1);
          heldAtExit=true;
        }
      }
      for(const rider of transit.passengers)assert.ok(rider.every(Number.isFinite));
    }
    const expected=city?["bus0","bus1","bus2","bus3","bus4","train","local","boat"]:["bus0","bus1","bus2","bus3"];
    if(city)assert.ok(heldAtExit,"bus should stop before the exit line");
    assert.deepEqual(stops,new Set(expected));
    assert.deepEqual(moving,new Set(city?["bus","boat","train","local"]:["bus","boat"]));
    const clock=transit.clock;
    transit.step(0,13,false,view);
    assert.equal(transit.clock,clock);
  });
}
