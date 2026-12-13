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
  let buildings=0;
  const noop=()=>{};
  const district=window.buildAirportDistrict({
    part(x,y,z,w,h,d,color,rot=0,shape,group){
      assert.ok(Number.isFinite(x+y+z+w+h+d)&&w>0&&h>0&&d>0);
      if(group==="homes")buildings++;
      const c=Math.abs(Math.cos(rot)),s=Math.abs(Math.sin(rot));
      const dx=(c*w+s*d)/2,dz=(s*w+c*d)/2;
      assert.ok(x-dx>=1100&&x+dx<=5400&&z-dz>=-1400&&z+dz<=2300);
    },
    trail(points){const path={points};routes.push(path);return path},
    sign:noop,streetLamp:noop,tree:noop,rect:noop,bench:noop,poolLight:noop,frontages
  });
  assert.ok(buildings>5000);
  const {surfaces,height,bridges}=district;
  for(const faces of Object.values(surfaces)){
    assert.ok(faces.length>0);
    for(const [a,b,c] of faces)for(const [x,y,z] of [a,b,c])
      assert.ok(x>=1100&&x<=5400&&z>=-1400&&z<=2300&&Number.isFinite(y));
  }
  const [,mx,,mz]=district.views.find(([name])=>name==="미카사강");
  assert.ok(height(mx,mz)>3);
  // The oblique crossing must not tilt across the road.
  for(const along of [-62,-30,0,30,62]){
    const edge=r=>height(mx+(along*215-r*61)/Math.hypot(215,61),mz-(along*61+r*215)/Math.hypot(215,61));
    assert.ok(Math.abs(edge(-19)-edge(19))<.01);
  }
  assert.equal(height(1320,225),0);
  assert.ok(bridges.some(([x,z])=>Math.hypot(x-mx,z-mz)>450));
  assert.ok(routes.find(r=>r.airportPath==="east").bridge);
  for(const p of district.traffic)for(const [x,z] of p.points)
    assert.ok(Math.abs(height(x+1,z)-height(x,z))<.1);
  assert.ok(district.traffic.some(t=>t.service));
  const {departure,arrival}=window.fukuokaAirport;
  assert.deepEqual(departure(101),departure(110));
  assert.equal(departure(101).status,"활주로 진입 대기");
  assert.ok(departure(173).y>50);
  assert.equal(arrival(260).u,-447.5);
  for(const [track,end] of [[departure,179],[arrival,277]]){
    let prev=track(0);
    for(let i=1;i<end*10;i++){
      const p=track(i/10);
      assert.ok(Math.hypot(p.u-prev.u,p.v-prev.v,p.y-prev.y)<13);
      for(const [u,v] of district.planes)assert.ok(Math.hypot(u-p.u,v-p.v)>40);
      prev=p;
    }
  }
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

test("jet has a tapered fuselage, full span and grounded landing gear",()=>{
  const model=window.fukuokaJet(true);
  assert.ok(model.shell.length>window.fukuokaJet(false).shell.length);
  assert.ok(model.cabin.length>0);
  const verts=group=>group.flatMap(t=>t.slice(1));
  for(const group of Object.values(model))for(const p of verts(group))assert.ok(p.every(Number.isFinite));
  const tips=verts(model.paint).map(p=>p[0]);
  assert.ok(Math.max(...tips)>17&&Math.min(...tips)<-17);
  assert.ok(verts(model.shell).filter(p=>p[2]>18.5).every(p=>Math.abs(p[0])<.6));
  assert.ok(Math.abs(Math.min(...verts(model.gear).map(p=>p[1])))<.01);
});
