import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import test from "node:test";

const window={};
for(const file of ["neighborhoods","journeys"]){
 runInNewContext(readFileSync("public/momochi/"+file+".js","utf8"),{window});
}
function path(points,y=3.89){
 let length=0;
 const spans=points.slice(1).map(([u,v],i)=>{
  const [x,z]=points[i],dx=u-x,dz=v-z,size=Math.hypot(dx,dz);
  const span={x,z,dx,dz,size,start:length,angle:Math.atan2(dx,dz)};
  length+=size;return span;
 });
 return {spans,length,y,width:4};
}
test("district facades remain inside rotated lots and below their roof",()=>{
 let pieces=0;
 const paints=new Set();
 for(const style of ["office","hotel","nightlife","residential","mixed","coastal"]){
  for(const h of [7,13,29,54])for(const turn of [0,.39]){
   window.detailFukuokaBuilding({x:130,z:-45,w:14,d:17,h,style,turn,
    part(x,y,z,w,sh,d,c,r){
     pieces++;paints.add(c);
     assert.ok([x,y,z,w,sh,d,r].every(Number.isFinite)&&w>0&&sh>0&&d>0);
     const a=Math.cos(turn)*(x-130)-Math.sin(turn)*(z+45);
     const b=Math.sin(turn)*(x-130)+Math.cos(turn)*(z+45);
     assert.ok(Math.abs(a)+w/2<=7.001&&Math.abs(b)+d/2<=8.501);
     assert.ok(y>=2&&y+sh<=h+2.01);
    }
   });
  }
 }
 assert.ok(pieces>1000&&paints.size>8);
 assert.equal(window.fukuokaNeighborhood("city",-700,0,()=>-245),"office");
 assert.equal(window.fukuokaNeighborhood("city",-100,0,()=>-245),"nightlife");
 assert.equal(window.fukuokaNeighborhood("airport",1300,200),"hotel");
 assert.equal(window.fukuokaNeighborhood("airport",4500,200),"residential");
});
test("errands use connected sidewalks without jumping to a nearby road or upper deck",()=>{
 const a=path([[0,0],[0,100]],3.25),b=path([[-100,50],[100,50]],3.29);
 const separated=path([[3,0],[3,40]]),upper=path([[0,0],[0,100]],14);
 const plan=window.createFukuokaJourneys([a,b,separated,upper],{
  area:"city",naka:()=>-400,shops:new Map([[0,{x:100,z:50}]])
 });
 const lunch=plan(a,4),commute=plan(a,0);
 assert.ok(lunch&&commute);
 assert.equal(lunch(0,20).hidden,true);
 assert.equal(commute(0,12).hidden,true);
 const sample=()=>Array.from({length:1800},(_,i)=>lunch(i*.25,12)).filter(p=>!p.hidden);
 const samples=sample();
 assert.deepEqual(sample(),samples);
 assert.ok(samples.some(p=>p.waiting)&&samples.some(p=>Math.abs(p.x)>10));
 for(const p of samples){
  assert.ok(Number.isFinite(p.x+p.z+p.a)&&[3.25,3.29].includes(p.path.y));
  assert.ok(Math.abs(p.x)<.001||Math.abs(p.z-50)<.001);
 }
 assert.equal(plan({...a,bike:true},8),null);
});
test("a raised footbridge never connects to the path passing below it",()=>{
 const low=path([[-100,50],[100,50]],3.87);
 const high=path([[0,0],[0,100]],3.87);high.bridge=true;
 const plan=window.createFukuokaJourneys([low,high],{
  area:"city",naka:()=>-400,shops:new Map(),height:()=>6
 });
 const trip=plan(low,4);assert.ok(trip);
 for(let t=0;t<400;t+=.7){
  const p=trip(t,12);if(p.hidden)continue;
  assert.equal(p.z,50);assert.equal(p.path,low);
 }
});
test("wet paving responds while paused and dries gradually, with lightweight effects disabled",()=>{
 const context={window:{},document:{createElement:()=>({width:0,height:0,getContext:()=>({
  createLinearGradient:()=>({addColorStop(){}}),fillRect(){}
 })})},console:{warn(){}}};
 for(const name of ["three.min","rainStreets"]){
  runInNewContext(readFileSync("public/momochi/"+name+".js","utf8"),context);
 }
 const T=context.THREE,scene=new T.Scene(),lights=[{x:0,y:3.9,z:0,w:7,d:9,shade:"#ffad4a",kind:"street"}];
 const effects=context.window.createFukuokaRainStreets({
  T,scene,paths:[path([[0,0],[0,100]])],lights,height:()=>0,upload(mesh){
   assert.ok(mesh.count<=mesh.instanceMatrix.count);
   assert.ok(mesh.instanceMatrix.array.subarray(0,mesh.count*16).every(Number.isFinite));
  }
 });
 const material=new T.MeshStandardMaterial();
 effects.surface(material);
 const shader={uniforms:{},vertexShader:"#include <begin_vertex>",fragmentShader:"#include <color_fragment>\n#include <roughnessmap_fragment>"};
 material.onBeforeCompile(shader);
 const frame={rain:true,dt:0,time:1,sky:2,light:false,view:{x:0,z:0},range:300,
  vehicles:[{x:0,z:0,y:3.73,a:0,w:2.5,length:5.4}],isOpen:()=>true,hour:20};
 effects.frame(frame);
 assert.ok(effects.wetness>.7&&shader.uniforms.streetWet.value===effects.wetness);
 assert.ok(scene.children.some(m=>m.count===6),"moving vehicle should produce a small wheel spray");
 effects.frame({...frame,rain:false,dt:10});
 assert.ok(effects.wetness>0&&effects.wetness<.78);
 effects.frame({...frame,rain:false,dt:100});
 assert.equal(effects.wetness,0);
 effects.frame({...frame,light:true});
 assert.ok(scene.children.every(m=>!m.visible||m.count===0));
});
