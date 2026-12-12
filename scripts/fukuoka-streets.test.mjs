import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";

const window={};
for(const file of ["cityMotion","roads"]){
  runInNewContext(readFileSync("public/momochi/"+file+".js","utf8"),{window});
}

test("people keep their identities during a crossing and clear the road before traffic starts",()=>{
  const animate=window.createFukuokaCrossing(73821);
  const sample=time=>{
    const crowd=[];
    animate(time,(p,x,z,a)=>crowd.push({id:p.id,x,z,a}));
    return crowd;
  };
  const start=sample(4);
  assert.deepEqual(start.map(p=>p.id),sample(12).map(p=>p.id));
  assert.notDeepEqual(start.map(p=>p.id),sample(36).map(p=>p.id));
  assert.deepEqual(start,sample(4));
  for(let i=0;i<50;i++){
    const moving=sample(i*32+10);
    assert.ok(moving.length>=4&&moving.length<=11);
    for(let t=21;t<32;t+=.25)assert.ok(sample(i*32+t).every(p=>Math.abs(p.x)>=12.9));
  }
});

for(const city of [true,false]){
  test((city?"Naka":"Momochi")+" bridge approaches match the road and support the full footpath",()=>{
    const z=city?-64:105,x=city?-286:-27;
    const paths=[],slopes=[];
    const {height,main}=window.buildFukuokaRoads({
      city,streets:[z],roads:[-616,334],naka:()=>x,hakata:()=>26,
      part(a,b,c,w,h,d,tint,rot,shape,group,slope){
        assert.ok([a,b,c,w,h,d].every(Number.isFinite)&&w>0&&h>0&&d>0);
        if(slope)slopes.push(slope);
      },
      trail(points){const p={points};paths.push(p);return p}
    });
    assert.ok(slopes.some(v=>v>0)&&slopes.some(v=>v<0));
    assert.equal(height(x,z),main.rise);
    assert.equal(height(x,z+45),0);
    const walk=paths.find(p=>p.bridge);
    for(const [a,b] of walk.points)assert.equal(height(a,b),0);
    assert.equal(height(x,walk.points[0][1]),main.rise);
    for(let i=1;i<=main.half;i++){
      assert.ok(height(x+i,z)<height(x+i-1,z));
      assert.equal(height(x+i,z),height(x-i,z));
    }
  });
}

test("the standalone pedestrian crossing interrupts the center and divider lines",()=>{
  const lines=[];
  window.buildFukuokaRoads({
    city:true,streets:[-64,227,610],roads:[697],naka:()=>-240,hakata:()=>20,
    crossX:697,crossZ:368,trail:()=>({}),
    part(x,y,z,w,h,d){
      if(Math.abs(x-697)<10 && y===3.67 && w<.4)lines.push([z-d/2,z+d/2]);
    }
  });
  assert.ok(lines.some(([,end])=>end===360));
  assert.ok(lines.some(([start])=>start===376));
  assert.ok(lines.every(([a,b])=>a>=376||b<=360));
});

test("Hankyu retains its name if the browser has no Japanese font",()=>{
  const words=[];
  const context={fillRect(){},fillText(word){words.push(word)}};
  const document={createElement:()=>({getContext:()=>context})};
  const scope={};
  runInNewContext(readFileSync("public/momochi/shops.js","utf8"),{window:scope,document});
  class Mesh {
    scale={set(){}};
    position={set(){}};
    rotation={};
  }
  const T={Mesh,PlaneGeometry:class {},CanvasTexture:class {},MeshBasicMaterial:class {}};
  const sign=scope.createFukuokaSigns({T,scene:{add(){}},labels:[]});
  sign(0,0,0,"HAKATA HANKYU","#333",0,53);
  assert.deepEqual(words,["HAKATA HANKYU","DEPARTMENT STORE"]);
});

test("Hakata terminal opens the east curb and separates turning traffic from through traffic",()=>{
  const network=window.fukuokaTraffic;
  const gates=network.entrances(network.stationX,1,240,597);
  assert.equal(gates.length,4);
  const curb=[];
  window.buildFukuokaRoads({
    city:true,streets:[-64,227,610],roads:[network.stationX],naka:()=>-240,hakata:()=>20,
    crossX:network.stationX,crossZ:368,trail:()=>({}),
    part(x,y,z,w,h,d){
      if(x>708&&x<713&&y+h>3.8)curb.push([z-d/2,z+d/2]);
    }
  });
  assert.ok(curb.length>0);
  for(const gate of gates)assert.ok(curb.every(([a,b])=>a>=gate+5||b<=gate-5));
  for(let t=0;t<32;t+=.5){
    const {exit,ns,walk,crossing}=network.lights(t);
    if(exit!==2)assert.equal(ns,2);
    if(walk)assert.equal(crossing,2);
  }
});

test("the full hull clears the boarding deck and its fenders on arrival and departure",()=>{
  const dock=window.fukuokaTraffic.landing(z=>-245+.48*z+30*Math.sin(z/145));
  const {course,beam,half,yaw}=dock;
  for(let z=dock.z-39;z<=dock.z+39;z+=.25){
    const angle=Math.atan2(course(z+.5)-course(z-.5),1);
    const offset=(course(z)-dock.x)*Math.cos(yaw)-(z-dock.z)*Math.sin(yaw);
    const along=(course(z)-dock.x)*Math.sin(yaw)+(z-dock.z)*Math.cos(yaw);
    if(Math.abs(along)>14.5+Math.hypot(beam,9))continue;
    const hullEdge=offset+beam*Math.abs(Math.cos(angle-yaw))+9*Math.abs(Math.sin(angle-yaw));
    assert.ok(hullEdge< -half-.32);
  }
});
