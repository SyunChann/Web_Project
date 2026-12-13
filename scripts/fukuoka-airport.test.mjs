import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import test from "node:test";

const window={};
for(const name of ["fukuokaData","airport"]){
  runInNewContext(readFileSync("public/momochi/"+name+".js","utf8"),{window});
}
const {runways,point,local}=window.fukuokaAirport;
const data=window.fukuokaData;

test("airport alignment matches both published runway axes",()=>{
  assert.equal(runways.length,2);
  for(const r of runways){
    const [,coords]=data.runway.find(([label])=>label===r.top+"/"+r.end);
    for(const direction of [-1,1]){
      const [x,z]=point(r.u,r.v+direction*r.length/2);
      assert.ok(coords.some(([a,b])=>Math.hypot(a-x,b-z)<32));
    }
  }
});

test("shuttle stays landside and the eastern promenades are walkable",()=>{
  const routes=[],frontages=[];
  const noop=()=>{};
  const district=window.buildAirportDistrict({
    part(x,y,z,w,h,d){assert.ok(Number.isFinite(x+y+z+w+h+d)&&w>0&&h>0&&d>0)},
    trail(points){const path={points};routes.push(path);return path},
    sign:noop,streetLamp:noop,tree:noop,rect:noop,bench:noop,poolLight:noop,frontages
  });
  const bus=district.traffic.find(t=>t.shuttle);
  for(const [i,[a,b]] of bus.points.entries()){
    const [c,d]=bus.points.at(i-1);
    for(let j=0;j<=20;j++){
      const [u,v]=local(a+(c-a)*j/20,b+(d-b)*j/20);
      for(const r of runways)assert.ok(Math.abs(u-r.u)>60||Math.abs(v-r.v)>r.length/2+70);
    }
  }
  for(const id of ["intl","dom","east","roof"]){
    const route=routes.find(p=>p.airportPath===id);
    assert.ok(route.points.length>=2);
  }
  assert.ok(frontages.length>20);
  assert.ok(frontages.some(lot=>lot.x>3000));
  assert.ok(frontages.some(lot=>lot.x<1600));
  assert.ok(data.shops.every(([x,z,k])=>Number.isFinite(x+z)&&k>=0&&k<=9));
});
