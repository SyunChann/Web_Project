(()=>{
'use strict';
const T=window.THREE,$=s=>document.querySelector(s),canvas=$('canvas'),tip=$('#tip');
if(!T){tip.textContent='화면을 불러오지 못했습니다. 새로고침해 주세요.';return}
let renderer;
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{tip.textContent='3D 화면을 보려면 브라우저에서 WebGL을 켜 주세요.';return}
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,16000);
let lightMode=false;
try{lightMode=localStorage.getItem("city-light")==="1"}catch{/* storage disabled */}
function resolution(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,lightMode?1:innerWidth<800?1.25:1.7));
 renderer.shadowMap.enabled=!lightMode;
 renderer.shadowMap.needsUpdate=true;
}
renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const sun=new T.DirectionalLight(0xfff4df,2.1),ambient=new T.HemisphereLight(0xf2fbff,0xffe3d5,1.65);
scene.add(sun,ambient);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-1530,right:1530,top:1530,bottom:-1530,near:1,far:6000});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.35;sun.shadow.bias=-.0002;
const shapes={box:new T.BoxGeometry(),round:new T.CylinderGeometry(.5,.5,1,40),leaf:new T.IcosahedronGeometry(.5,0),cone:new T.ConeGeometry(.5,1,8),dome:new T.SphereGeometry(.5,48,16,0,Math.PI*2,0,Math.PI/2),tri:new T.CylinderGeometry(.58,.58,1,3)};
const clockHands=[];
let stationBoard;
const batches={},obj=new T.Object3D(),color=new T.Color();
let seed=82473;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rand()*a.length)];
function part(x,y,z,w,h,d,c,rot=0,shape='box',group='city',slope=0){
 if(group==='city'&&shape==='box'&&h<=12){
  if(['#b0bf89','#91b365','#7d9946'].includes(c))group='grass';
  if(['#d9d5c7','#dfc6ac','#dad6ca','#c7c5b7','#d8c7a9','#cdc8b8','#d7be9a'].includes(c))group='paving';
  if(['#429ead','#398495','#4aa8ab','#539ba7'].includes(c))group='water';
  if(c==='#efd5a1')group='sand';
 }
 const key=group+'-'+shape;
 (batches[key]??=[]).push([x,y+h/2,z,w,h,d,c,rot,slope]);
}
const trim=(x,y,z,w,h,d,c)=>part(x,y,z,w,h,d,c,0,'box','trim');
const rect=(x,z,w,d,c,y=1,h=1,r=0)=>part(x,y,z,w,h,d,c,r);
const circle=(x,y,z,w,h,d,c)=>part(x,y,z,w,h,d,c,0,'round');
const white='#faf2df',glass='#427788',metal='#cdd6d0',sand='#efd5a1';
const area=document.body.dataset.area;
const downtown=area==='city',east=area==='airport',coast=!downtown&&!east;
const extent=east?{left:1100,right:5400,top:-1400,bottom:2300}:{left:-1100,right:1100,top:-830,bottom:830};
if(east){
 for(const [y,h,tint] of [[-91,30,'#293f46'],[-61,9,'#a18768'],[-52,43,'#c49b74'],[-9,11,'#c7c5b7']])
  part(3250,y,450,4300,h,3700,tint);
 Object.assign(sun.shadow.camera,{left:-2930,right:2930,top:2900,bottom:-2900,far:12000});
 sun.shadow.camera.updateProjectionMatrix();
 sun.target.position.set(3250,0,450);scene.add(sun.target);
}else{
 part(0,-91,0,2200,30,1660,'#293f46');part(0,-61,0,2200,9,1660,'#a18768');part(0,-52,0,2200,43,1660,'#c49b74');
 part(0,-9,0,2200,9,1660,'#429ead');
}
const network=window.fukuokaTraffic;
const paths=[],seats=[],glassPanels=[],frontages=[],poolsOfLight=[],clerks=[],venues=[];
const poolLight=(x,y,z,w,d,shade,kind='street')=>poolsOfLight.push({x,y,z,w,d,shade,kind});
const streets=east?[]:downtown?[-672,-447,-321,-64,227,610,757]:[-321,105,299,545,761];
const roadCenters=east?[]:downtown?[-1020,-815,-616,334,522,697,1059]:[-1000,-800,-645,-302,-110,72,290,718,952];
function roadClear(x,z,pad){
 return streets.every(b=>Math.abs(b-z)>(b===105?18:downtown?13:11)+pad)
  && (z< -335&&!downtown||roadCenters.every(a=>Math.abs(a-x)>11+pad));
}
let season=0,winter=false;
const winterTrees=[];
const leaves=['#54874a','#93af4d','#387449','#78a647','#2f6640','#628e40'];
function tree(x,z,h=9+rand()*10,y=2){
 if(!east&&y<5&&(!roadClear(x,z,h*.46)||(!downtown&&(x>-61&&x<10||z< -308&&(x< -965||x> -135&&x<20||x>619)))||(downtown&&(Math.abs(x-naka(z))<52||Math.abs(x-hakata(z))<20))))return;
 const c=rand()<.115?'#ffbfd1':pick(leaves),angle=rand()*Math.PI*2;
 part(x,y,z,h*.046,h*.64,h*.046,'#70543d');
 winterTrees.push([x,y,z,h,angle,c==='#2f6640'||c==='#387449']);
 for(let k=0;k<3;k++){
  const a=angle+k*2.35,r=k===0?0:h*.17;
  const w=h*(.48+rand()*.16)*(1+.17*Math.sin(angle)),size=h*(k===0?.75:.53);
  part(x+r*Math.sin(a),y+h*(k===0?.4:.24+rand()*.12),z+r*Math.cos(a),w,size,w,c,a,'leaf','trees');
 }
}
// Keep a clear strip on both sides of garden paths, including their bends.
function plantBeds(bounds,n,beds,walks,base=2){
 const [l,t,r,b]=bounds;
 for(let i=0;i<n;i++){
  const x=l+rand()*(r-l),z=t+rand()*(b-t),h=5+rand()**.8*12,pad=h*.55;
  if(beds.some(([a,u,c,v])=>x>a-pad&&x<c+pad&&z>u-pad&&z<v+pad))continue;
  if(walks.some(({spans,width})=>spans.some(({x:a,z:u,dx,dz,size})=>{
   const f=Math.max(0,Math.min(1,((x-a)*dx+(z-u)*dz)/(size*size)));
   return Math.hypot(x-a-f*dx,z-u-f*dz)<width/2+pad*.8;
  })))continue;
  tree(x,z,h,base);
 }
}
function block(x,z,w,d,h){
 for(const k of [-1,1]){
  fine(x+k*(w/2-.6),h+4,z,.4,1.1,d,metal);
  fine(x,h+4,z+k*(d/2-.6),w,1.1,.4,metal);
 }
 for(let i=0;i<3;i++){
  fine(x+i*3,h+4,z-7,2.7,1.7,2.7,white);
  fine(x+i*3,h+5.7,z-7,2,.15,2,'#677781');
 }
 fine(x,2,z+d/2+.5,w*.63,4,1,glass);
 fine(x,6,z+d/2+1,w*.68,.4,3,'#974830');
 const wall=pick(['#ddd8cb','#c8c4be','#d6997b','#b1bcbc','#e8e1d2','#b7b3a3']),pane=pick(['#477787','#657680','#325669','#768d8c']);
 part(x,2,z,w,h,d,wall);
 for(let y=4;y<h;y+=5)part(x,y,z,w+.64,2.7,d+.64,pane,0,'box','windows');
 for(let i=-w/2+4;i<w/2;i+=7)trim(x+i,3,z,1,h,d+1.1,wall);
 for(let i=-d/2+4;i<d/2;i+=8)trim(x,3,z+i,w+1.1,h,1,wall);
 rect(x,z,w+1,d+1,white,h+2);rect(x,z,w-2,d-2,pick([metal,'#849c9c','#97a5a1']),h+3);
 trim(x-w*.19,h+4,z,w*.33,4,d*.38,white);trim(x+w*.23,h+4,z+3,4,2,4,'#5f7276');
 window.detailFukuokaBuilding({part,x,z,w,d,h,style:window.fukuokaNeighborhood(area,x,z,naka)});
}

// Central Fukuoka: approximate local metres east/south of 33.590 N, 130.408 E.
// The western bank curves around ACROS. Ease the tributary into the main channel.
function naka(z){
 const x=-245+.48*z+30*Math.sin(z/145);
 const t=Math.max(0,Math.min(1,(z+470)/222));
 return x+(Math.max(x,-291+(z+245)*.026)-x)*t*t*(3-2*t);
}
function hakata(z){
 const t=Math.max(0,Math.min(1,(z-240)/235));
 const f=t*t*(3-2*t);
 return (30+.09*z)*(1-f)+(naka(z)+30)*f;
}
// Shared world-space water for the bay, canal, ponds and river strips.
const tide={time:{value:0},night:{value:0},rain:{value:0},winter:{value:0},zoom:{value:0}};
function waterMaterial(){
 const mat=new T.MeshStandardMaterial({roughness:.32,metalness:.09});
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{waveTime:tide.time,nightMix:tide.night,rainMix:tide.rain,iceMix:tide.winter,wideView:tide.zoom});
  shader.vertexShader='varying vec3 vSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec4 waterPoint=vec4(position,1.);
   #ifdef USE_INSTANCING
    waterPoint=instanceMatrix*waterPoint;
   #endif
   vSurface=(modelMatrix*waterPoint).xyz;
  `);
  shader.fragmentShader=`
   varying vec3 vSurface;
   uniform float waveTime,nightMix,rainMix,iceMix,wideView;
   float swell(vec2 p,float t){
    return sin(p.x*.54+p.y*1.51+t+sin(p.x*.37-t*.2))*.48+
     sin(p.x*-.71+p.y*2.37-t*.8+sin(p.y*.17))*.31+
     sin(p.x*1.07+p.y*3.81+t*1.3)*.21;
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
   vec2 wp=vSurface.xz;
   float sea=${coast?'1.':'0.'}*step(wp.y,-320.)*step(vSurface.y,.1);
   float t=waveTime*(.85+rainMix*.44);
   float ripple=swell(wp,t)*(1.-wideView);
   float roll=swell(wp*.21,t*.54);
   float swellHeight=roll*.6+ripple*.4;
   float coastX=wp.x<0.?-545.:320.;
   float halfBeach=wp.x<0.?425.:302.5;
   float edgeX=abs(wp.x-coastX);
   float strand=sea*(1.-smoothstep(halfBeach-16.,halfBeach,edgeX));
   float shoreZ=(wp.x<0.?-416.:-482.)-10.*pow(min(1.,edgeX/halfBeach),2.)+2.*sin(wp.x*.04);
   float depth=shoreZ-wp.y;
   float lagoon=strand*(1.-smoothstep(0.,112.,depth));
   vec3 base=mix(vec3(.025,.175,.213),vec3(.013,.117,.214),sea);
   base=mix(base,vec3(.075,.5,.496),lagoon);
   base=mix(base,vec3(.45,.63,.56),lagoon*(1.-smoothstep(-1.,13.,depth)));
   base=mix(base,vec3(.085,.196,.244),iceMix*.4+rainMix*.36);
   base*=1.+swellHeight*.24;
   float foamLine=depth+.96*ripple+1.6*roll;
   float wash=1.-smoothstep(.2,1.8+wideView*2.,abs(foamLine-2.-1.6*sin(t*.9)));
   float crest=smoothstep(.76,.98,cos(foamLine*.48+t*1.43))*(.48+.5*ripple);
   float foam=strand*(wash+crest*(1.-smoothstep(3.,40.,depth)));
   diffuseColor.rgb=mix(base,vec3(.83,.95,.93),clamp(foam,0.,.91));
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 slope=vec2(roll*.105+ripple*.08,swellHeight*.28);
   normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
  `).replace('#include <emissivemap_fragment>',`
   float shine=smoothstep(.46,.88,swellHeight);
   vec3 reflected=mix(vec3(.69,.85,1.),vec3(1.,.47,.17),nightMix);
   float column=pow(.5+.5*sin(wp.x*.22+wp.y*.05+ripple),10.);
   totalEmissiveRadiance+=reflected*(shine*.28+.025)*(1.-rainMix*.55)*
    mix(1.,column*(1.-sea)*2.2+sea*.36,nightMix);
  `);
 };
 return mat;
}
const water=waterMaterial();
// Sample both edges at the same stations so the water and quay share a continuous outline.
function ribbon(center,from,to,left,right,height,tint){
 const coords=[],indices=[],uv=[];
 const steps=Math.ceil((to-from)/3);
 for(let i=0;i<=steps;i++){
  const z=from+(to-from)*i/steps,x=center(z);
  coords.push(x+left,height,z,x+right,height,z);uv.push(0,i,1,i);
  const n=i*2;
  if(i)indices.push(n-2,n,n-1,n-1,n,n+1);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,tint==='#398495'?water:new T.MeshStandardMaterial({color:tint}));
 mesh.receiveShadow=true;scene.add(mesh);
}
// Profiled stone revetments. Follow the rivers instead of extending the paving through the water.
function revetment(center,w,side,end){
 const verts=[],colors=[],triangles=[];
 const profile=[[0,2.43,0x6e7975],[1.2,3.02,0xa39e92],[1.28,3.52,0x777872],[2.2,3.61,0xede1cb],
  [2.35,3.37,0xc5b593],[4,3.36,0xb9a992],[7.9,2.02,0x92a171]];
 const n=profile.length;
 let connect=false;
 for(let z=-830;z<=end;z+=2){
  const x=center(z);
  if((center===naka&&side===1&&z>=-50&&z<=210)||
     (z>255&&center===hakata&&x-naka(z)<82)||
     (z>255&&side===1&&center===naka&&x+58>hakata(z)-20&&z<470)){
   connect=false;continue;
  }
  for(let j=0;j<n;j++){
   const [offset,y,c]=profile[j],i=verts.length/3;
   verts.push(x+side*(w+offset),y,z);
   color.set(c).multiplyScalar((z%10===0&&j<4)?.83:1);
   colors.push(color.r,color.g,color.b);
   if(connect&&j)triangles.push(i-n-1,i-1,i,i-n-1,i,i-n);
  }
  connect=true;
 }
 const surface=new T.BufferGeometry();
 surface.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 surface.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 surface.setIndex(triangles);surface.computeVertexNormals();
 const mesh=new T.Mesh(surface,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.receiveShadow=true;scene.add(mesh);
}
function riverfront(){
 const landing=network.landing(naka);
 const gateZ=landing.point(landing.bank,0)[1];
 for(const [center,w] of [[naka,51],[hakata,19]]){
  for(const side of [-1,1])revetment(center,w,side,center===naka?830:466);
  ribbon(center,-830,830,-w,w,2.51,'#398495');
 }
 ribbon(naka,-48,209,49,78,2.62,'#cdb899');
 ribbon(naka,-48,209,49,59,2.76,'#bd8c5f');
 ribbon(naka,-48,209,59,60,2.78,'#f1dcc1');
 ribbon(naka,-48,209,49,49.55,2.81,'#625849');
 for(let z=-47;z<209;z+=1.2){
  const x=naka(z);
  fine(x+54,2.765,z,9.9,.023,.055,'#856043');
 }
 for(let z=-47;z<206;z+=3){
  const x=naka(z)+49.5,dx=naka(z+3)-naka(z);
  if(z>=gateZ-2.2&&z<=gateZ+2.2)continue;
  part(x,2.77,z,.19,1.35,.19,'#394c4e');
  if(z+3>gateZ-2.2&&z<gateZ+2.2)continue;
  for(const y of [3.25,4.04])part(x+dx/2,y,z+1.5,.15,.12,Math.hypot(dx,3)+.05,'#405458',Math.atan2(dx,3));
 }
 for(let z=-29;z<208;z+=15){
  const x=naka(z);
  if(Math.abs(z-gateZ)<4)continue;
  streetLamp(x+50.6,z,2.78);
  glow(x+49.65,4.16,z,.47,.32,.47,'#ffdb95');
  tree(x+76,z,7,2.62);
  if(z>140)bench(x+62,z,2.62);
 }
}
// Hakata west exit. The station mall shares the concourse, KITTE stands across the south plaza.
function terminal(){
 const west=-Math.PI/2;
 function stop({z,inlet,outlet,bus}){
  const {platformX:x,laneX:lane,stationX,halfWidth:w,exitLine}=network;
  const shade=bus?'#256b76':'#285242',asphalt='#60696c',edge=stationX+11;
  const north=inlet+w,south=outlet-w,mid=(north+south)/2;
  // Both driveways meet the through road at exactly the same elevation.
  for(const d of [inlet,outlet]){
   rect((edge+lane+w)/2,d,lane+w-edge,2*w,asphalt,1.95,1.7);
   for(let i=-3;i<=3;i++)rect(stationX+13.25,d+i*1.35,4,.72,white,3.68,.05);
   for(const s of [-1,1])fine(stationX+13.45,3.88,d+s*(w+.73),1.55,.06,1.4,'#deb259');
  }
  rect(lane,mid,2*w,south-north,asphalt,1.95,1.7);
  rect((edge+lane-w)/2,mid,lane-w-edge,south-north,'#d8d3c6',2.1,1.72);
  rect(x,mid,20,south-north,'#d3ccbb',3.83,.07);
  for(const side of [-1,1]){
   fine(lane+side*(w-.45),3.66,mid,.24,.05,south-north-7,white);
   for(let i=-2;i<=2;i++)part(x+side*4,3.89,z+i*11,.45,4.16,.45,metal);
   fine(lane-w-.7,3.91,z+side*12,.48,.055,22,'#dbb959');
  }
  function arrow(px,pz,dir){
   fine(px,3.68,pz,5.3,.05,.38,white);
   for(const d of [-1,1])part(px+dir*1.62,3.68,pz+d*.67,2.72,.05,.4,white,d*dir*.55,'box','fine');
  }
  arrow(732,inlet,1);arrow(732,outlet,-1);
  rect(exitLine,outlet,.66,2*w-.8,white,3.69,.05);
  for(const side of [-1,1])for(let i=-3;i<=3;i++)rect(lane,z+side*21+i*.88,9,.48,white,3.69,.05);
  fine(lane,3.7,z+16,8.75,.055,.58,white);
  rect(x,z,12,53,shade,8,.55);
  for(const side of [-1,1])glow(x+side*6,8,z,.32,.42,53,'#fdefc5');
  for(let i=-4;i<=4;i++)rect(x,z+i*5,11,4.55,'#a7c9ca',8.56,.13);
  for(let i=-2;i<=2;i++){
   bench(x,z+i*10,3.9);
   glow(x+3,7.72,z+i*10,1,.22,7,'#fff2cc');
  }
  for(const s of [-1,1]){
   part(x+s*6.28,8.52,z,.46,3.53,13.5,shade);
   shopSign(x+s*6.57,10.27,z,bus?'BUS':'TAXI',shade,-s*west,13);
  }
  trail([[x+8,z-20],[x+8,z+20]],3.98,0,7).terminalQueue=true;
 }
 network.bays.forEach(stop);
 // South wing of JR Hakata City
 part(848,3,503,98,61,88,'#ded1bb');
 for(let y=7;y<62;y+=6)part(848,y,503,99,3.9,89,glass,0,'box','windows');
 for(let z=461;z<548;z+=5)part(798,3,z,1.6,61,.65,'#ebdac1');
 rect(848,503,101,91,white,64,1);
 part(796,46,502,2.44,15,55,'#493e39');
 shopSign(794.65,53.5,502,'HAKATA HANKYU','#493e39',west,53);
 for(const z of [483,492,501,510,519])fine(795,3,z,1.8,7.1,7,glass);
 rect(786,503,24,74,'#b69a71',10,1);
 // KITTE Hakata / Marui
 part(751,3,551,64,50,75,'#e8e1d4');
 for(let y=6;y<50;y+=5)part(751,y,551,65,3.6,76,'#4e7280',0,'box','windows');
 for(let z=515;z<588;z+=4)part(718,3,z,.95,50,.7,white);
 for(let x=721;x<783;x+=4)part(x,3,512,.8,50,1.6,white);
 rect(751,551,67,78,white,53,1.3);
 rect(751,551,59,70,'#859391',54.3,.4);
 for(let j=0;j<5;j++)fine(734+j*8,54.7,560,6,2,8,metal);
 part(717,40,549,2,11.6,42,'#f5efe5');shopSign(715.79,45.76,549,'KITTE','#f5efe5',west,41);
 part(751,41,511,37,10.8,1,'#fcf9ee');shopSign(751,46.38,510.38,'OIOI','#fcf9ee',Math.PI,36);
 rect(749,509,60,7,metal,9,1);
 for(let x=732;x<=768;x+=4)fine(x,3,512,3.6,5.9,1.81,glass);
 trail([[768,258],[768,381],[768,443],[768,499],[790,499],[790,576]],3.25,5,44);
 rect(715,368,8,7,'#d8d3c6',2,1.42);
 trail([[717,368],[747,368],[768,368],[786,381]],3.29,5,18);
 for(let z=267;z<458;z+=14)if(z<380||z>438)tree(777,z,8,3);
}
// Each main block is split into uneven lots. Keep the quay and landmark footprints open.
function buildNeighborhoods(){
 const xs=downtown?[-1100,...roadCenters.slice(0,-1),907]:[-1100,...roadCenters,1100];
 const zs=downtown?[-830,...streets,830]:[...streets,830];
 const reserved=downtown?[
  [708,239,910,585],[73,-292,293,-83],[81,-48,296,209],
  [-235,-147,-140,-83],[-604,-279,-350,-17],[-795,-299,-639,-123],[-779,-44,-642,13]
 ]:[
  [-951,-220,-858,-148],[-627,-306,-322,528],[91,-306,697,80],[-291,-288,-123,52],[-961,-237,-843,98],[-790,24,-742,54]
 ];
 function free(x,z,w,d){
  const l=x-w/2,r=x+w/2,t=z-d/2,b=z+d/2;
  if(reserved.some(([x1,z1,x2,z2])=>r>x1&&l<x2&&b>z1&&t<z2))return false;
  if(!downtown)return r< -91||l>41;
  // Both waterways approach each other in the south.
  const bank=t<212&&b> -50?82:67;
  if(r>naka(t)-67&&l<naka(b)+bank)return false;
  return t>475||r<Math.min(hakata(t),hakata(b))-31||l>Math.max(hakata(t),hakata(b))+31;
 }
 function split(lo,hi,size){
  const n=Math.max(1,Math.round((hi-lo)/size)),step=(hi-lo)/n;
  return Array.from({length:n+1},(_,i)=>i===0?lo:i===n?hi:lo+step*(i+(rand()-.5)*.34));
 }
 function alley(a,b,k,vertical){
  const n=Math.ceil((b-a)/9),step=(b-a)/n;
  let start=null;
  for(let i=0;i<=n;i++){
   const t=a+i*step;
   if(i<n&&(vertical?free(k,t+step/2,7,step):free(t+step/2,k,step,7))){
    if(start===null)start=t;
   }else if(start!==null){
    const mid=(t+start)/2,len=t-start;
    const strip=(width,y,c)=>rect(vertical?k:mid,vertical?mid:k,vertical?width:len,vertical?len:width,c,y,.13);
    strip(7,2.04,'#dad6ca');strip(4.85,2.18,'#90918c');
    if(len>39&&rand()<.36)trail(vertical?[[k,start+3],[k,t-3]]:[[start+3,k],[t-3,k]],2.34,0,Math.ceil(len/72));
    start=null;
   }
  }
 }
 function infill(x,z,w,d){
  if(!free(x,z,w,d))return;
  if(rand()<.075){
   rect(x,z,w,d,'#91b365',2,.24);
   for(let k=0;k<7;k++)tree(x+(rand()-.5)*Math.max(0,w-11),z+(rand()-.5)*Math.max(0,d-11),6+rand()*6,2.24);
   return;
  }
  const style=window.fukuokaNeighborhood(area,x,z,naka);
  const h=rand(),high=w>17&&d>17&&h>.72;
  if(high&&h>.92){block(x,z,w,d,17+Math.floor(rand()*9)*5);return}
  const height=high?(style==='hotel'?27:23)+Math.floor(rand()*5)*4:7+Math.floor(h*4)*4;
  const wall=pick(['#c5c2bc','#e8dbcb','#c5d0cf','#cc9a7b','#e8dfcf','#bcbab1','#b8a198','#f2eee4']);
  part(x,2,z,w,height,d,wall,0,'box','homes');
  window.detailFukuokaBuilding({part,x,z,w,d,h:height,style});
  if(!high&&rand()<.47){
   const a=rand()<.5;
   part(x,height+2,z,(a?w:d)+.7,2+rand()*3,(a?d:w)+.7,pick(['#6c777f','#935849','#566570','#8f8783','#728d90','#456079']),a?0:Math.PI/2,'gable');
  }else{
   rect(x,z,w+.35,d+.35,pick(['#d2d1c5','#879996','#b5bcb7','#b0a69a','#e9dcca']),height+2,.64);
   part(x-w*.14,height+2.64,z-d*.12,w*.34,1.72,d*.26,white);
   trim(x+w*.24,height+2.64,z+.18*d,2.1,1.2,2,'#798687');
  }
  if(rand()<.28)trim(x,5.25,z+d/2,w*.83,.36,1.1,metal);
  // Select readable ground-floor shop fronts on the road side of existing lots.
  if(w>11&&height>=7)for(const side of [-1,1]){
   const face=z+side*d/2;
   if(streets.some(line=>Math.abs(line-face)<(line===105?36:29)&&side*(line-face)>(line===105?25.8:downtown?20.85:19.35))){
    frontages.push({x,z:face,w,side,y:3.72+deck.height(x,face+side*8)});break;
   }
  }

 }
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
  const l=xs[i-1]+(i===1?1:16),r=xs[i]-(i===xs.length-1?(downtown?8:1):16);
  const t=zs[j-1]+(zs[j-1]===105?23:downtown&&j===1?1:18);
  const b=zs[j]-(zs[j]===105?23:j===zs.length-1?1:18);
  const columns=split(l,r,72+rand()*25),rows=split(t,b,57+rand()*20);
  for(const x of columns.slice(1,-1))alley(t,b,x,true);
  for(const z of rows.slice(1,-1))alley(l,r,z,false);
  for(let u=1;u<columns.length;u++)for(let v=1;v<rows.length;v++){
   const a=columns[u-1]+3.6,c=columns[u]-3.6,f=rows[v-1]+3.6,g=rows[v]-3.6;
   if(c-a<9||g-f<9)continue;
   const depth=split(f,g,19+rand()*12);
   for(let m=1;m<depth.length;m++){
    const lots=split(a,c,14+rand()*10),z=(depth[m-1]+depth[m])/2,d=depth[m]-depth[m-1]-2;
    for(let k=1;k<lots.length;k++){
     const w=lots[k]-lots[k-1]-2,x=(lots[k]+lots[k-1])/2;
     if(w>7&&d>8)infill(x,z,w,d);
    }
   }
  }
 }
 // Sidewalks stop at intersections and continue across the bridge decks.
 for(const z of streets)for(let i=1;i<roadCenters.length;i++){
  const a=roadCenters[i-1]+16,b=roadCenters[i]-16,side=i%2?1:-1;
  const y=z+side*(z===105?20.3:downtown?15.3:13.8);
  if(downtown&&a>700)continue;
  if(z!==(downtown?-64:105)||a>deck.main.x||b<deck.main.x)trail([[a,y],[b,y]],3.89,0,Math.ceil((b-a)/76));
 }
 for(const x of roadCenters)for(let i=1;i<streets.length;i++){
  const a=streets[i-1]+(streets[i-1]===105?23:18),b=streets[i]-(streets[i]===105?23:18);
  const side=i%2?1:-1;
  if(i%3!==0){
   const cuts=network.entrances(x,side,a,b).map(z=>[z-6,z+6]);
   for(const [lo,hi] of network.segments(a,b,cuts))
    if(hi-lo>8)trail([[x+side*13.3,lo],[x+side*13.3,hi]],3.89,0,Math.ceil((hi-lo)/81));
  }
  for(let z=a+10;z<b-6;z+=13+rand()*12){
   const u=x-side*16.5;
   if(free(u,z,5,5)&&roadClear(u,z,4.5))tree(u,z,6+rand()*2,2);
  }
 }
}
function gable(){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([
  -.5,-.5,-.5,.5,-.5,-.5,-.5,-.5,.5,.5,-.5,.5,-.5,.5,0,.5,.5,0
 ],3));
 geo.setIndex([0,4,5,0,5,1,2,3,5,2,5,4,0,2,4,1,5,3]);
 const roof=geo.toNonIndexed();roof.computeVertexNormals();return roof;
}
shapes.gable=gable();
// A hipped copper roof with upturned corners. Each row also defines the tile seams.
function shrineRoof(x,y,z,w,d,h){
 const coords=[],indices=[],ribs=[];
 const profile=[[1,0],[.94,.16],[.72,.29],[.46,.5],[.19,.81],[.02,1]];
 const point=(row,side,t)=>{
  const [f,lift]=profile[row],a=(w-d*.83+d*.83*f)/2,b=d*.5*f;
  const u=[t,1,-t,-1][side],v=[1,-t,-1,t][side];
  return [x+a*u,y+h*(lift+.16*Math.pow(Math.abs(t),3)*f),z+b*v];
 };
 for(let side=0;side<4;side++){
  const n=Math.round((side%2?d:w)/.92);
  for(let i=0;i<=n;i++)for(let j=0;j<profile.length;j++){
   const p=point(j,side,2*i/n-1),k=coords.length/3;
   coords.push(...p);
   if(i&&j){
    const prev=k-profile.length;
    indices.push(prev-1,k,prev,k,prev-1,k-1);
   }
   if(j>0)ribs.push(...p,...point(j-1,side,2*i/n-1));
   if(i&&j<2)ribs.push(...p,...point(j,side,2*(i-1)/n-1));
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const roof=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x355755,side:T.DoubleSide}));
 roof.castShadow=roof.receiveShadow=true;scene.add(roof);
 const lines=new T.BufferGeometry();
 lines.setAttribute('position',new T.Float32BufferAttribute(ribs,3));
 const tiles=new T.LineSegments(lines,new T.LineBasicMaterial({color:0x6c8881}));
 tiles.position.y=.065;scene.add(tiles);
 const ridge=w-d*.8;
 part(x,y+h-.18,z,ridge+1.5,.85,1.2,'#203c3e');
 for(const s of [-1,1])part(x+s*ridge/2,y+h,z,.82,1.26,1.3,'#d1ac5e');
}
function kushida(){
 const cedar='#823b29',lacquer='#bc442a',slate='#48565a',gold='#d7ae59',stone='#bcb7a9';
 rect(184,-189,214,203,'#91b365',2,.32);
 rect(177,-169,151,104,'#d9d5c7',2.32,.27);
 const halls=[[177,-180,55,34,14],[119,-156,30,22,8],[239,-156,29,21,9],[177,-224,33,26,11]];
 for(const [x,z,w,d,h] of halls){
  const face=z+d*.35;
  rect(x,z,w*.86,d*.84,stone,2.59,1.4);
  rect(x,z,w*.83,d*.81,cedar,3.99,.8);
  part(x,4.79,z,w*.7,h-2,d*.61,white);
  part(x,4.79,z+d*.31,w*.68,h-2,.4,'#53312a');
  for(let i=-3;i<=3;i++){
   const a=x+i*w*.118;
   for(const side of [-1,1]){
    part(a,4.79,z+side*d*.35,.91,h-.5,.94,cedar);
    part(a,h+2.6,z+side*d*.35,2.1,1.2,2,lacquer);
    trim(a,h+3,z+side*d*.35,3,.4,3,gold);
   }
   if(i<3)for(let k=1;k<=6;k++)trim(a+w*.118*k/7,5,face-.4,.16,h-3,.2,'#b58a56');
   if(i!==0){
    circle(a,h+1,face+1,1.48,2.2,1.48,'#f8deac');
    for(const yy of [h+.9,h+3.1])part(a,yy,face+1,1,.28,1,slate);
   }
  }
  for(const s of [-1,1]){
   for(let i=-2;i<=2;i++)part(x+s*w*.355,4.79,z+d*i*.13,.6,h-.5,.7,cedar);
   part(x,h+1,z+s*d*.35,w*.8,.79,1,lacquer);
  }
  for(let j=0;j<3;j++)rect(x,z,w*(.81+j*.05),d*(.81+j*.05),[cedar,white,slate][j],h+3.8+j*.49,.5);
  shrineRoof(x,h+5.26,z,w,d,h*.65);
  for(let i=0;i<6;i++)rect(x,face+6-i*.81,w*.32,1,stone,2.59,.36*(i+1));
 }
 // Gate, stone lanterns and the axial approach to the worship hall.
 // A projecting portico, bell cord, folded paper streamers and vermilion rails.
 for(const s of [-1,1]){
  const x=177+s*8.35;
  circle(x,2.59,-160,2,1,2,stone);
  circle(x,3.59,-160,1.04,10.8,1.04,cedar);
  part(x,13.8,-160,2.3,1.33,2.3,lacquer);
  for(let j=0;j<6;j++)part(x+s*(2+j*2.55),4.79,-166.7,.33,1.72,.33,lacquer);
  for(const y of [5.43,6.4])part(x+s*8.3,y,-166.7,13.6,.24,.38,lacquer);
 }
 part(177,14.96,-160,21,1,1.2,cedar);
 part(177,15.94,-161,22,.3,8,gold);
 shrineRoof(177,16.24,-161,24,10,4);
 for(let j=-15;j<=15;j++){
  const x=177+j*.52,y=11.3+.01*j*j;
  trim(x,y,-159.92,.61,.78,.67,'#bf935a');
  if(j%5===0){
   trim(x,y-.45,-159.92,.65,.69,.67,'#ad782f');
   for(let k=0;k<4;k++)trim(x+k%2*.26,y-1-k*.37,-159.92,.52,.4,.1,white);
  }
 }
 for(const s of [-1,1])trim(177+.21*s,5.4,-161,.22,5.7,.25,s===1?white:lacquer);
 part(177,4.7,-163,5.6,1.4,1.55,cedar);
 for(let j=-5;j<=5;j++)trim(177+j*.49,6.1,-163,.28,.15,1.65,gold);
 for(const s of [-1,1]){
  const x=177+s*9;
  circle(x,2.32,-105,3,1.25,3,slate);
  circle(x,3.57,-105,1.9,15,1.9,lacquer);
  part(x,17,-105,3.4,1,3,cedar);
  for(const z of [-114,-120,-133,-141,-153]){
   const a=177+s*8;
   rect(a,z,2.5,2.5,stone,2.59,.5);
   circle(a,3.09,z,.87,2.1,.87,'#8b9089');
   rect(a,z,1.86,1.86,slate,5.16,.44);
   glow(a,5.6,z,1.27,1.23,1.27,'#ffda8e');
   part(a,6.83,z,3.3,1.5,3.3,slate,0,'cone');
   circle(a,8.2,z,.58,.6,.58,stone);
  }
 }
 part(177,13,-105,26,1.26,1.35,lacquer);
 part(177,14,-105,10.6,3.75,1.24,cedar);
 part(177,17.6,-105,30,1.13,2.14,lacquer);
 for(let j=-7;j<=7;j++)part(177+j*2.1,18.73+j*j*.02,-105,2.14,.7,2.55,'#2a3838');
 for(const x of [92,277])for(let j=0;j<35;j++){
  const z=-280+j*5.5;
  part(x,2.32,z,.43,2.62,.55,cedar);part(x,4.45,z,.58,.45,5.5,lacquer);
 }
 const walks=[
  trail([[177,-83],[177,-126],[177,-152]],2.76,10,9,'#c0b9a8'),
  trail([[177,-126],[121,-126],[104,-117],[97,-136],[97,-184],[118,-202],[134,-202],[139,-238],[175,-257],[222,-251],[258,-216],[264,-167],[262,-126],[177,-126]],2.7,4.6,21),
  trail([[119,-126],[119,-140]],2.73,6,2),
  trail([[239,-126],[239,-140]],2.73,6,2),
  trail([[97,-184],[133,-184],[143,-163],[143,-126]],2.71,4,6),
  trail([[182,-145],[213,-145],[213,-184],[252,-184],[264,-167]],2.72,4,7)
 ];
 // Keep the centre clear for the first-person approach. Visitors on the
 // outer paths maintain spacing instead of overtaking at path bends.
 for(const path of walks)path.shrine=true;
 const beds=halls.map(([x,z,w,d])=>[x-w/2-1,z-d/2-1,x+w/2+1,z+d/2+7]);
 beds.push([155,-163,199,-90],[95,-182,258,-117],[205,-117,223,-98]);
 plantBeds([83,-285,284,-92],920,beds,walks,2.32);
 for(const x of [154,201]){
  for(const z of [-134,-151]){
   rect(x,z,9,8,stone,2.59,.43);rect(x,z,8,7,'#7d9946',3.02,.28);
   tree(x,z,9,3.3);
  }
 }
 for(const x of [115,136,235])for(const z of [-108,-98]){
  rect(x,z,8,8,stone,2.32,.48);rect(x,z,7.3,7.3,'#7d9946',2.8,.28);
  tree(x,z,8+rand()*4,3.08);
 }
}
function buildDowntown(){
 rect(0,0,2200,1660,'#c7c5b7',-9,11);
 // Two riverbanks with a tapering entertainment district between them.
 riverfront();
 // Preserve the seeded neighbourhood layout formerly following the wave markers.
 for(let i=0;i<664;i++)rand();
 buildNeighborhoods();
 for(let z=-800;z<805;z+=15){
  const x=naka(z);
  if(streets.every(b=>Math.abs(b-z)>18)){
   if(z< -275||z> -18)tree(x-60,z,10);
   if(z<325&&(z< -287||z>209))tree(x+60,z,8);
   if(z>=-35&&z<=130){
    rect(x+68,z,12,8,'#b73f29',6,1);
    fine(x+72,2.56,z,.42,3.45,7.84,'#754631');
    for(const end of [-3,3])fine(x+64,2,z+end,.28,4,.28,'#7a4630');
    part(x+62,6.09,z,.48,1.73,8.65,'#693e2b');
   }
  }
 }
 // Hakata station, platforms, concourse, forecourt and clock.
 // Open stairwells through the viaduct rather than drawing visitors through its slab.
 rect(960,(-830+274)/2,120,1104,'#858b8e',10,2);
 rect(960,(300+830)/2,120,530,'#858b8e',10,2);
 for(let z=-800;z<820;z+=38){
  if(streets.some(b=>Math.abs(b-z)<20))continue;
  for(const x of [905,960,1015])part(x,2,z,3.5,8,4.5,'#a59f94');
  part(960,9,z,120,1,5,metal);
 }
 const rail=network.rails;
 for(let lane=0;lane<rail.count;lane++){
  const x=rail.first+lane*rail.spacing,platform=x+rail.platformOffset;
  rect(x,287,7.4,26,'#858b8e',10,2);
  rect(x,0,7.4,1660,'#787675',12,.09);
  for(let z=-824;z<830;z+=4)fine(x,12.09,z,5.55,.11,.6,'#65635d');
  for(const d of [-2,2])rect(x+d,0,.37,1660,metal,12.2,rail.top-12.2);
  if(lane===rail.count-1)continue;
  rect(platform,(183+274)/2,7.9,91,white,12,3);
  rect(platform,(300+633)/2,7.9,333,white,12,3);
  for(const side of [-1,1])rect(platform+side*3.5,287,.9,26,white,12,3);
  for(let step=0;step<42;step++){
   const z=300-(step+.5)*26/42,top=15-(step+.5)*11.75/42;
   fine(platform,top-.2,z,6,.2,26/42+.025,white);
   if(step%7===0)for(const side of [-1,1])fine(platform+side*2.8,top,z,.12,1.08,.12,metal);
  }
  for(const side of [-1,1]){
   const length=Math.hypot(26,11.75);
   part(platform+side*2.8,10.225-length/2,287,.11,length,.11,metal,Math.PI/2,'box','fine',Math.atan2(26,11.75));
  }
  for(const z of [238,578]){
   rect(platform,z,7.78,88,'#91a6ab',20,.72);
   for(const j of [-39,0,39])fine(platform,15,z+j,.45,5,.45,'#b4bdbf');
   glow(platform-2,19.77,z,.67,.23,86,'#fff1d8');
  }
  for(const s of [-1,1]){
   fine(platform+s*3.25,15,rail.center,.52,.06,448,'#e1b94e');
   fine(platform+s*3.85,15,rail.center,.15,.07,448,'#dad8cc');
  }
 }
 // The north concourse runs below the rails and opens directly onto the plaza.
 rect(899,274,222,7,'#dad6ca',3.1,.15);
 rect(899,274,222,6.6,metal,7.8,.22);
 for(const z of [271.8,276.2])fine(899,7.48,z,220,.15,.21,'#f4dfac');
 rect(785,274,28,8,'#dad6ca',3.1,.15);
 for(const z of [272.4,275.6]){
  fine(790,3.25,z,2.2,1.1,.42,'#6b807e');
  glow(790,4.37,z,.68,.06,.33,'#53c79a');
 }
 shopSign(786.8,6.1,274,'改札  EXIT','#285a65',-Math.PI/2,6.2);
 rect(815,414,196,330,'#dad6ca',2,1);
 part(853,3,415,98,54,255,'#eae6dc');
 for(let y=9;y<56;y+=5)part(803,y,415,3,3,245,glass,0,'box','windows');
 for(let z=295;z<541;z+=8)part(801,3,z,3,54,1.2,white);
 rect(851,415,103,260,metal,57,3);
 part(797,3,408,11,55,45,glass);rect(771,408,63,50,metal,15,2);
 const clockFace=new T.Mesh(new T.CircleGeometry(12,40),new T.MeshBasicMaterial({color:0xfff5d5}));
 clockFace.position.set(791,40,408);clockFace.rotation.y=-Math.PI/2;scene.add(clockFace);
 for(const length of [6,9]){
  const hand=new T.Mesh(new T.BoxGeometry(.85,length,.91).translate(0,length/2,0),new T.MeshBasicMaterial({color:0x32464f}));
  hand.position.set(790,40,408);
  clockHands.push(hand);scene.add(hand);
 }
 for(let i=0;i<12;i++){let t=i*Math.PI/6;part(790,39.5+10*Math.sin(t),408+10*Math.cos(t),1,1,1,glass)}
 
 // Curved terracotta galleries around the canal and fountain.
 rect(189,79,211,254,'#dfc6ac',2,1);
 rect(178,73,37,220,'#4aa8ab',3,.4);
 part(178,3,76,82,1,82,'#5caebd',0,'round','water');
// Continuous annular sections share a single roof instead of overlapping box tops.
 const arc=(inner,outer,y,height,tint)=>{
  const outline=new T.Shape();
  outline.absarc(0,0,outer,-1.5,1.5,false);
  outline.absarc(0,0,inner,1.5,-1.5,true);outline.closePath();
  const geo=new T.ExtrudeGeometry(outline,{depth:height,bevelEnabled:false,curveSegments:42});
  geo.rotateX(-Math.PI/2);
  const body=new T.Mesh(geo,new T.MeshStandardMaterial({color:tint}));
  body.position.set(178,y,76);body.scale.z=105/91;
  body.castShadow=true;body.receiveShadow=true;scene.add(body);
 };
 arc(68,114,3,40,'#bc6143');
 arc(66,116,43,1.1,'#e3c8a0');arc(68,114,44.1,.45,'#9da39a');
 arc(66,67,44.1,1,'#f4dec0');arc(115,116,44.1,1,'#f4dec0');
 for(let i=0;i<54;i++){
  const a=-1.5+(i+.5)*3/54;
  const panel=(r,y,w,h,d,c,kind)=>part(178+r*Math.cos(a),y,76+r*105/91*Math.sin(a),d,h,w,c,-Math.atan2(91*Math.sin(a),105*Math.cos(a)),'box',kind);
  for(const r of [67.8,114.2]){
   const span=r/18*Math.hypot(Math.sin(a),105/91*Math.cos(a));
   for(let floor=0;floor<7;floor++){
    const y=4+floor*5.55;
    panel(r,y,span*.89,3.65,1,(i+floor)%4?'#355463':'#588092','windows');
    panel(r,y+3.7,span*1.01,.48,1.6,'#ffce85','city');
    panel(r,y, .19,3.65,1.2,'#c4b7a5','trim');
   }
   if(i%6===0)panel(r,3,1.9,40,2.4,'#de8647','city');
  }
  if(i%4===0){
   panel(95,44.6,8,2,6,'#d9dedb','city');
   panel(95,46.65,6,.12,4,'#536466','trim');
  }
 }
 for(const z of [2,150]){
  circle(116,3,z,58,49,70,'#ab513e');
  for(let y=6;y<50;y+=6){
   circle(116,y,z,59,3.7,71,'#395765');
   circle(116,y+3.7,z,61,.65,73,'#f4b874');
  }
  for(let i=0;i<40;i++){
   const a=i*Math.PI/20;
   part(116+29.5*Math.sin(a),3,z+35.5*Math.cos(a),.85,49,1.3,'#df946e',a);
  }
  circle(116,52,z,61,1.4,73,white);circle(116,53.4,z,56,.5,68,'#a9b3ad');
  circle(116,54,z,34,2,40,glass);circle(116,56,z,35,.4,41,metal);
 }
 for(const z of [-18,170])for(const side of [-1,1])tree(178+side*27,z,10);
 for(const side of [-1,1]){
  const a=side*1.5;
  for(let j=0;j<8;j++){
   const r=71+j*5.65;
   const x=178+r*Math.cos(a)-.45,z=76+r*105/91*Math.sin(a)+side*.04;
   for(let y=4;y<42;y+=5.55){
    part(x,y,z,1,3.65,5.7,glass,side*.061,'box','windows');
    part(x,y+3.7,z,1.4,.5,6.6,white,side*.061);
   }
  }
 }
 for(let i=0;i<28;i++){
  const a=-1.52+i*.11;
  tree(178+57*Math.cos(a),76+60*Math.sin(a),8+i%4,3);
 }
 kushida();
 // ACROS stepped gardens and Tenjin Central Park.
 rect(-477,-146,244,250,'#91b365',2,.7);
 for(let i=0;i<14;i++){
  const z=-238+i*8,h=61-i*4;
  part(-477,2,z,148,h,9,glass);
  part(-477,h-2,z,148.5,3,9.5,'#456578',0,'box','windows');
  rect(-477,z,151,9,'#7d9946',h+2,1);
  for(let k=0;k<31;k++)tree(-548+k*4.7,z+rand()*1.2+.5,4+rand()*3.2,h+3);
 }
 for(let i=0;i<6;i++){
  const a=-459+i*11;
  bench(a,-117,2.7);
 }
 const park=[
  trail([[-587,-82],[-573,-103],[-542,-114],[-502,-119],[-477,-115],[-443,-102],[-406,-105],[-378,-82]],2.92,5,15),
  trail([[-477,-128],[-477,-115],[-488,-99],[-488,-82]],2.95,7,5,'#ddd2b7'),
  trail([[-542,-114],[-533,-94],[-514,-82]],2.93,4,4),
  trail([[-406,-105],[-386,-129],[-386,-237],[-412,-255],[-551,-255],[-584,-205],[-573,-103]],2.91,4.5,23),
  trail([[-533,-94],[-570,-94],[-573,-103]],2.89,3,3),
  trail([[-590,-45],[-553,-33],[-507,-35],[-468,-30],[-423,-38],[-384,-28],[-360,-45]],2.88,5,13)
 ];
 plantBeds([-592,-265,-364,-86],600,[[-555,-243,-399,-128]],park,2.7);
 for(const [x,z] of [[-547,-102],[-516,-115],[-470,-101],[-418,-98],[-495,-40],[-447,-39]]){
  bench(x,z,2.7);streetLamp(x-3,z,2.7);
 }
 for(let i=0;i<19;i++)tree(-578+i*11,-44,6+rand()*3,2.7);
 for(const x of [-758,-681])for(const z of [-266,-161]){
  block(x,z,58,60,50+rand()*44);
 }
}

const {x:crossX,z:crossZ}=network.crossing(downtown);
const deck=east?{height:()=>0}:window.buildFukuokaRoads({city:downtown,streets,roads:roadCenters,naka,hakata,part,trail,crossX,crossZ});
if(downtown)buildDowntown();
else if(coast){
for(let i=0;i<6000;i++)rand();
function land(x,z,w,d){part(x,-6,z,w,8,d,'#b0bf89')}
land(-716,260,768,1140);land(-191,260,278,1140);land(551,168,1098,1324);
land(-551,-333,838,85);land(319,-410,600,61);
for(const [x,z,w] of [[-545,-376,850],[320,-442,605]]){
 // A curved intertidal slope follows the same shore as the animated breakers.
 const points=[],colors=[],indices=[];
 for(let i=0;i<=100;i++){
  const u=i/50-1,px=x+u*w/2;
  const waterline=z-40-10*u*u+2*Math.sin(px*.04);
  const rows=[[waterline-3,-.65,'#ae8961'],[waterline,0,'#ba926a'],[waterline+6,1.52,'#ceaa73'],[z-18,2.4,sand],[z+39.5,2.4,sand],[z+39.5,0,'#aa845c']];
  rows.forEach(([pz,y,c],j)=>{
   const id=points.length/3;
   points.push(px,y,pz);colors.push(...new T.Color(c).toArray());
   if(i&&j)indices.push(id-7,id-6,id-1,id-1,id-6,id);
  });
 }
 const beach=new T.BufferGeometry();
 beach.setAttribute('position',new T.Float32BufferAttribute(points,3));
 beach.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 beach.setIndex(indices);beach.computeVertexNormals();
 const beachMesh=new T.Mesh(beach,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
 beachMesh.receiveShadow=true;scene.add(beachMesh);
 rect(x,z+34,w,8,white,2.6,.6);
 // Retain the neighbourhood seed after replacing the old scattered beach props.
 for(let i=0;i<195;i++)rand();
 for(let i=0;i<Math.floor(w/27);i++){
  const px=x-w/2+20+i*27,pz=z+12+Math.sin(i*3.8)*5;
  if(Math.abs(px+484)<32)continue;
  const fabric=['#e46a43','#267988','#fcf6e4','#d59a49'][i%4];
  part(px,2.4,pz,.16,3.05,.16,white,0,'box','summer');
  part(px,5.45,pz,5.8,1.48,5.8,fabric,0,'cone','summer');
  for(const side of [-1,1]){
   part(px+side*1.5,2.45,pz-1,1.1,.24,3.2,white,0,'box','summer');
   part(px+side*1.5,2.69,pz-1,1,.12,3,fabric,0,'box','summer');
  }
 }
 for(const end of [-1,1])for(let i=0;i<24;i++){
  const px=x+end*(w/2-15),pz=z-46-i*2.9;
  part(px,.03,pz,4+i%3,1.95+i%2,4.3,i%2?'#797e78':'#928e82',i*.7,'leaf');
 }
 for(const end of [-1,1])rect(x+end*(w/2-6),z-54,14,126,'#8c9994',0,4);
}
rect(-27,259,55,1140,'#539ba7',.25,.35);
for(const x of [-59,6]){
 const sign=x<0?1:-1;
 rect(x,250,9,1150,'#958e83',.45,2.1);
 rect(x,250,9,1150,'#cfc6b6',2.55,.38);
 rect(x+sign*4,250,.78,1150,'#eae2cf',2.93,.5);
 for(let z=-300;z<815;z+=16){
  if(streets.some(v=>Math.abs(z-v)<23))continue;
  fine(x+sign*4,3.4,z,.24,1.08,.25,'#3a5558');
  fine(x+sign*4,4.41,z,.14,.13,16,'#3a5558');
 }
}
buildNeighborhoods();
for(const x of [-83,33])for(let z=-280;z<815;z+=10)tree(x,z,8+rand()*5);
// Momochi waterfront and chapel
rect(-484,-481,46,228,'#aa8061',1,4);rect(-484,-525,178,87,'#bd9678',1,5);
for(let i=0;i<7;i++){let x=-556+i*24;part(x,6,-510,22,12,38,white);for(const y of [8,13])part(x,y,-510,22.5,3,38.5,glass,0,'box','windows');part(x,18,-510,23,5,38,'#b7553e')}
part(-484,6,-541,32,25,34,white);part(-484,31,-541,35,24,36,'#427989',0,'cone');part(-484,55,-541,1,10,1,white);
for(let i=0;i<7;i++){rect(-590,-516+i*12,44,2,white,1,1);rect(-609,-511+i*12,17,5,white,1,3)}
// Tower plaza, mirrored triangular shaft and observation gallery
rect(-475,-72,276,294,'#d9d5c7',2,1);rect(-475,-128,65,314,white,3,.3);
for(const side of [-1,1])for(let i=0;i<10;i++){
 const x=-475+side*39,z=-247+i*11;
 rect(x,z,9,9,'#bfbeb4',3,.65);
 rect(x,z,8,8,'#7f9b5d',3.65,.45);
 for(let j=-3;j<=3;j++)fine(x+j,4.1,z+3,.75,.46,.8,j%2?'#f4928c':'#efb961');
}
// Garden loops link each side of the tower forecourt to the museum block.
const gardens=[
 trail([[-475,-284],[-537,-262],[-568,-203],[-548,-149],[-583,-74],[-560,21],[-522,66],[-475,65],[-399,55],[-374,6],[-401,-69],[-380,-178],[-412,-247],[-475,-284]],3.48,5,31),
 trail([[-475,65],[-475,82]],3.52,8,2),
 trail([[-494,-52],[-541,-63],[-583,-74]],3.51,5,6),
 trail([[-451,-113],[-422,-101],[-401,-69]],3.51,5,5),
 trail([[-475,128],[-505,145],[-554,151],[-590,187],[-574,238],[-520,256],[-481,276],[-423,259],[-371,222],[-367,183],[-399,145],[-475,128]],2.27,6,28),
 trail([[-554,151],[-520,182],[-500,212],[-520,256]],2.29,4,8),
 trail([[-371,222],[-433,213],[-482,226],[-500,212]],2.31,4,7)
];
plantBeds([-607,-214,-342,71],630,[[-525,-253,-426,57]],gardens,3);
plantBeds([-609,-290,-341,-223],225,[[-526,-259,-425,-215]],gardens);
plantBeds([-618,135,-333,274],615,[[-503,153,-403,223]],gardens);
// A timber landing meets the cross path at the pond's south bank.
circle(-451,2,181,77,.22,42,'#b4aa92');
part(-451,2.22,181,75,.07,40,'#518d92',0,'round','water');
for(let i=0;i<96;i++){
 const a=i*Math.PI/48;
 if(i<4||i>92)continue;
 const x=-451+37.3*Math.sin(a),z=181+20*Math.cos(a);
 const size=1+.47*Math.sin(i*15);
 part(x,2.06,z,2.9*size,size,2.4*size,i%2?'#797a68':'#91917a',a,'leaf');
 if(i%7<4)for(let j=-2;j<=2;j++){
  fine(x+j*.56,2.17,z+Math.cos(j),.28,.89+Math.cos(j*3)*.35,.28,j%2?'#668341':'#91a947');
 }
 if(i%4===0)fine(x*.75-451*.25,2.3,z*.75+181*.25,1+size,.03,.24,'#84babc');
}
rect(-451,199,15,9,'#a47350',2.29,.44);
for(let i=0;i<14;i++)fine(-457.5+i,2.73,199,.91,.06,9,'#bb936a');
for(const x of [-458,-444]){
 for(let z=195;z<204;z+=4)part(x,2.72,z,.26,1.28,.26,'#664d3e');
 part(x,3.94,199,.32,.22,8.6,'#70533d');
}
trail([[-451,218],[-451,205],[-451,199]],2.81,4,2,'#b69672');
for(const x of [-483,-478,-422,-417]){
 bench(x,208,2);streetLamp(x-2,208,2);
}
for(let i=0;i<2;i++){
 const x=i?-201:-904,z=i?-120:-68;
 const loop=trail([[x,z-129],[x+40,z-85],[x+25,z+4],[x+42,z+91],[x,z+117],[x-30,z+72],[x-33,z-70],[x,z-129]],2.28,4,15);
 plantBeds([x-50,z-137,x+50,z+126],360,[],[loop]);
}
part(-475,3,18,85,10,62,glass,0,'box','windows');
for(let x=-516;x<-432;x+=4)part(x,3,18,.36,10,62.5,white);
for(let z=-12;z<49;z+=4)part(-475,3,z,85.5,10,.36,white);
for(let j=0;j<10;j++){
 const x=-511+j*8;
 fine(x,15,40,5,2,4,metal);
 circle(x,17,40,3.4,.3,3.4,'#465962');
}
rect(-475,18,89,65,white,13,2);
const tri=(y,w,h,c,group='city')=>part(-475,y,18,w,h,w,c,0,'tri',group);
tri(15,43,107,'#427f9c','windows');
for(let i=15;i<122;i+=4)tri(i,43.5,.55,metal);
for(let i=0;i<3;i++){
 let a=i*2*Math.PI/3;part(-475+24.6*Math.sin(a),15,18+24.6*Math.cos(a),2,114,2,white);
}
tri(117,49,13,'#26475c');for(const y of [117,122,127,130])tri(y,50,1,white);
tri(131,39,18,'#6ba1af');tri(149,41,3,metal);
for(const [y,w,h,c] of [[152,8,29,white],[181,5,19,'#c65541'],[200,3,18,white],[218,1.5,19,'#bc453b']])circle(-475,y,18,w,h,w,c);
for(let i=0;i<7;i++)circle(-475,154+i*5,18,14,1,14,metal);
// Museum reflecting pool and galleries
rect(-474,424,300,171,'#d8c7a9',2,1);
part(-474,3,452,215,26,78,'#c4ad8e');rect(-474,452,220,85,metal,29,3);
for(let y=7;y<28;y+=6)part(-474,y,452,216,3,79,glass,0,'box','windows');
part(-474,4,410,111,22,10,glass,0,'box','windows');
for(let i=-5;i<=5;i++)part(-474+i*10,3,404,3,25,5,white);
rect(-474,362,151,42,'#57a7ad',3,1);for(let i=0;i<8;i++)rect(-474,390+i*2,78,2,white,3,i*.8+1);
const museumWalk=trail([[-475,316],[-542,332],[-579,374],[-598,424],[-596,496],[-498,510],[-368,509],[-346,436],[-366,376],[-411,337],[-475,316]],3.23,5,32);
plantBeds([-617,343,-332,507],425,[[-588,399,-359,498],[-556,331,-392,400]],[museumWalk],3);

// Stadium and seafront hotel
rect(511,-125,371,359,'#cdc8b8',2,4);
circle(519,6,-137,320,36,320,'#9f8776');
for(let i=0;i<5;i++)circle(519,10+i*7,-137,325,3,325,i===4?white:'#555b5f');
part(519,1,-137,332,82,332,'#b9b2a8',0,'dome');
for(let i=0;i<72;i++){let a=i*Math.PI/36;part(519+160*Math.sin(a),6,-137,3,33,5,metal,a)}
for(let i=0;i<3;i++){let a=i*Math.PI*2/3;for(let j=0;j<34;j++){let b=j*Math.PI/68;part(519+166*Math.sin(b)*Math.sin(a),42+41*Math.cos(b),-137+166*Math.sin(b)*Math.cos(a),2,1,8,'#8c8882',a)}}
for(let i=0;i<13;i++){
 let x=127+i*10,z=-214+(i-6)**2*.83,h=130-Math.abs(i-6)*3;
 part(x,2,z,11,h,41,'#6396a3',0,'box','windows');for(let y=6;y<h;y+=5)part(x,y,z,11,1,42,white);
 rect(x,z,11,44,white,h+2,2)
}

const hotelWalk=trail([[91,-110],[134,-118],[219,-95],[255,-37],[225,33],[172,48],[112,9],[134,-51],[175,-87],[219,-95]],2.32,5,25);
plantBeds([103,-137,261,66],395,[],[hotelWalk]);
}

// Small street furniture is batched by district tile and only drawn close up.
function fine(x,y,z,w,h,d,c){part(x,y,z,w,h,d,c,0,'box','fine')}
function glow(x,y,z,w,h,d,c){part(x,y,z,w,h,d,c,0,'box','lights')}
function vending(x,z,y){
 fine(x,y,z,1.9,2.5,1,'#c3342a');
 glow(x,y+1,z+.54,1.65,1.3,.1,'#e9fbff');
 for(let i=0;i<6;i++)for(let j=0;j<2;j++)fine(x-.68+i*.27,y+1.14+j*.56,z+.62,.17,.34,.12,['#df4733','#235c9a','#d5aa3c'][i%3]);
 fine(x,y+.25,z+.52,1.1,.35,.12,'#27353b');
}
function bench(x,z,y){
 for(let i=-1;i<=1;i++)fine(x,y+.52,z+i*.24,3,.12,.2,'#996343');
 for(const side of [-1,1])fine(x+side,y,z,.2,.55,.7,'#324447');
 fine(x,y+.66,z-.33,3,.55,.1,'#b77a4f');
}
function streetLamp(x,z,y){
 fine(x,y,z,.25,6,.25,'#33484a');fine(x,y+6,z,2,.18,.25,'#33484a');
 glow(x+.8,y+5.8,z,.95,.22,.45,'#ffdf8b');
 poolLight(x,y+.11,z,13,8,'#ffdf9a');
}
for(const z of streets)for(let x=-1060;x<1080;x+=46){
 const side=z===105?20:14;
 if(roadCenters.some(a=>Math.abs(a-x)<22)||deck.height(x,z)||deck.height(x+6,z))continue;
 streetLamp(x,z+side,3.86);
 if((x+1060)%92===0)bench(x+6,z+side,3.86);
}
// The same channel controls each signal face and its approaching vehicles.
const lightChannels=new Set();
function mast(x,z,dx,dz,channel){
 const horizontal=dx!==0;
 const px=x+dx,pz=z+dz;
 fine(x,3.65,z,.3,6.07,.3,'#34404a');
 fine(x+dx/2,9.44,z+dz/2,Math.abs(dx)+.31,.26,Math.abs(dz)+.31,metal);
 fine(px,8.27,pz,horizontal?3.68:.62,1.23,horizontal?.62:3.68,'#24343d');
 lightChannels.add(channel);
 for(const [i,lamp] of ['green','amber','red'].entries()){
  const offset=(i-1)*1.14;
  part(px+(horizontal?offset:0),8.54,pz+(horizontal?0:offset),
   horizontal?.72:.79,.72,horizontal?.79:.72,'#252528',0,'box',channel+lamp);
 }
}
function mainSignals(x,z,offset,channel){
 for(const side of [-1,1])mast(x+side*14.76,z+side*offset,-side*9.45,0,channel);
}
for(const x of roadCenters)for(const z of streets){
 const radius=z===105?18:downtown?13:11.5;
 mainSignals(x,z,radius+2.5,'ns');
 for(const s of [-1,1])mast(x+14.75*s,z-s*(radius+2.5),0,s*(radius/2+2.5),'ew');
}
if(downtown)for(const bay of network.bays){
 mainSignals(network.stationX,bay.outlet,7.35,'ns');
 mast(network.exitLine-3.6,bay.outlet+6.15,0,-6.15,'exit');
 if(!bay.bus)mainSignals(network.stationX,bay.inlet,7.35,'ns');
}
if(!east)mainSignals(crossX,crossZ,5.7,'crossing');
const labels=[];
const shutters=[];
const mountedSign=window.createFukuokaSigns({T,scene,labels});
function shopSign(x,y,z,word,tint,angle=0,width=9,ratio){
 const {ctx,map,japanese}=mountedSign(x,y,z,word,tint,angle,width,ratio);
 if(word==='JR   HAKATA'){
  let previous='';
  stationBoard=(hour,arrived)=>{
   const m=Math.floor(hour*60);
   const label=String(Math.floor(hour)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+'   '+(arrived?(japanese?'停車中':'AT STOP'):'HAKATA');
   if(label===previous)return;
   previous=label;
   ctx.fillStyle='#213e4f';ctx.fillRect(6,6,244,68);
   ctx.font='bold 32px sans-serif';ctx.fillStyle=arrived?'#ffcb65':'#fffae7';ctx.fillText(label,128,52,230);
   map.needsUpdate=true;
   clockHands[0].rotation.x=Math.PI*hour/6;
   clockHands[1].rotation.x=Math.PI*m/30;
  };
 }
}
const shopTypes=['LAWSON','7-ELEVEN','FamilyMart'];
function trail(points,y,width,count,tint='#d7be9a',bike=false){
 // Round gravel-path bends while keeping entrances and short approach paths fixed.
 if(width&&tint==='#d7be9a'&&points.length>2){
  const smoothed=[points[0]];
  for(let i=1;i<points.length-1;i++){
   const [x,z]=points[i];
   const edge=([u,v])=>{
    const f=Math.min(.23,6/Math.hypot(u-x,v-z));
    return [x+(u-x)*f,z+(v-z)*f];
   };
   const [a,b]=edge(points[i-1]),[c,d]=edge(points[i+1]);
   smoothed.push([a,b],[(a+c+2*x)/4,(b+d+2*z)/4],[c,d]);
  }
  points=[...smoothed,points.at(-1)];
 }
 const spans=[];let length=0;
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z;
  const size=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
  spans.push({x,z,dx,dz,size,angle,start:length});length+=size;
 }
 const loop=Math.hypot(points[0][0]-points.at(-1)[0],points[0][1]-points.at(-1)[1])<.1;
 if(!bike)count=Math.min(count,Math.max(1,Math.floor(length/8)));
 const route={spans,length,y,count,bike,loop,width,tint};
 paths.push(route);
 return route;
}
function promenade(x,z,y,n){
 for(let i=-3;i<=3;i++){
  bench(x+i*11,z,y);streetLamp(x+i*11-4,z,y);
  if(i%2===0)seats.push([x+i*11,z+.24,y+.58,0]);
 }
 vending(x+37,z,y);trail([[x-37,z+4],[x+37,z+4]],y+.06,5,n);
}
// The cherry avenue below uses one crown per sapling.
const airport=east?window.buildAirportDistrict({part,rect,tree,trail,sign:shopSign,poolLight,frontages,streetLamp,bench}):null;
const wetMaterials=[];
let fieldMaterial;
if(airport){
 deck.height=airport.height;
 // Airport rivers and profiled road decks use shared world coordinates.
 // Keep them in a handful of static buffers, including on mobile.
 const stone=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.9});
 wetMaterials.push(stone);
 water.side=T.DoubleSide;
 for(const [kind,triangles] of Object.entries(airport.surfaces)){
  const vertices=new Float32Array(triangles.length*9),rgb=new Float32Array(vertices.length);
  const color=new T.Color();
  for(const [i,[a,b,c,tint]] of triangles.entries()){
   if(tint)color.set(tint);
   for(const [j,p] of [a,b,c].entries()){
    const k=i*9+j*3;
    vertices.set(p,k);
    color.toArray(rgb,k);
   }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(vertices,3));
  if(kind==='land')geometry.setAttribute('color',new T.BufferAttribute(rgb,3));
  geometry.computeVertexNormals();
  let material=kind==='water'?water:stone;
  if(kind==='field'){
   // Alternate subtle mowing bands across the grass in runway coordinates.
   const {local}=window.fukuokaAirport;
   const uv=[];
   for(let i=0;i<vertices.length;i+=3){
    const [u,v]=local(vertices[i],vertices[i+2]);
    uv.push(u/68,v/68);
   }
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   fieldMaterial=new T.MeshLambertMaterial({color:'#93a673',side:T.DoubleSide});
   material=fieldMaterial;
  }
  const mesh=new T.Mesh(geometry,material);
  mesh.receiveShadow=true;
  scene.add(mesh);
  triangles.length=0;
 }
}
const treeCrowns=batches['trees-leaf'].length;
const signals=[];
if(!east){
for(let j=-6;j<=6;j++)rect(crossX+j*1.65,crossZ,1,6,white,3.77,.06);
for(const d of [-1,1])rect(crossX-d*5.45,crossZ+d*6,10.5,.7,white,3.77,.06);
for(const side of [-1,1]){
 const x=crossX+side*12.4,postZ=crossZ-side*4.18;
 fine(x,3.68,postZ,.3,4,.3,'#293742');
 fine(x,6,postZ,.52,2,1.34,'#172b35');
 for(const i of [0,1]){
  const lamp=new T.Mesh(shapes.box,new T.MeshBasicMaterial());
  lamp.position.set(x-side*.32,6.55+i*.9,postZ);lamp.scale.set(.22,.68,.77);
  signals.push(lamp);scene.add(lamp);
 }
}
}
if(downtown){
 terminal();
 part(790.92,18.21,408,.93,9.1,36,'#24434b');
 shopSign(790.33,22.76,408,'博多駅','#24434b',-Math.PI/2,35);
 for(let j=-4;j<=4;j++)fine(787,3,408+j*4,2,8,3.74,'#324f59');
 shopSign(177,15.89,-104.34,'櫛田神社','#563129',0,10);
 shopSign(201,31,181,'CANAL CITY','#913735',0,32);
 for(let i=0;i<12;i++){
  const z=-35+i*15,x=naka(z)+68;
  // Service alley, cook's worktop and seating face the river.
  fine(x-1,2.58,z,9.2,.14,7.7,'#916746');
  fine(x-5.2,2.72,z,1,1.07,7,'#b78959');
  fine(x-5.23,3.79,z,1.36,.11,7.4,'#ddae76');
  fine(x+2.86,2.72,z,1.68,1.14,7.5,'#4c5050');
  fine(x+2.86,3.86,z,1.87,.09,7.61,'#c8cecb');
  for(const k of [-1,1]){
   fine(x+3.3,4.56,z+k*2.16,1.09,.12,3.14,'#c78852');
   for(let j=0;j<6;j++)fine(x+3.04,4.68,z+k*2.16+j*.45-1.12,.24,.48+j%2*.16,.26,
    ['#78894b','#95473a','#f4d578','#41676b'][(j+i)%4]);
   fine(x-2.9,2.72,z+k*3.36,3.4,.98,.58,'#663823');
  }
  for(let j=-2;j<=2;j++){
   const dz=z+j*1.32;
   fine(x-5.28,3.94,dz,.58,.08,.53,'#f3ead3');
   if((j+i)%2===0)fine(x-5.26,4.02,dz,.41,.095,.4,'#c88039');
   fine(x-5,3.94,dz+.4,.16,.31,.16,'#ad3832');
  }
  for(const k of [-1,1]){
   part(x+2.78,3.95,z+k*1.05,1.16,.54,1.16,'#5c686e',0,'round','fine');
   part(x+2.78,4.49,z+k*1.05,1.04,.06,1.04,i%2?'#975127':'#edc273',0,'round','fine');
  }
  fine(x-1.25,2.72,z-2.12,1.32,.98,1.27,'#73452a');
  fine(x-1.25,3.7,z-2.12,1.41,.09,1.33,'#cbb590');
  part(x-1.4,5.71,z,1.18,.19,5.93,'#ffe4ac',0,'box','yatai');
  poolLight(x-3,2.81,z,14,10,'#ffb44d','yatai');
  poolLight(x-8,2.85,z,8,6,'#ffab56','yatai');
  for(let j=0;j<8;j++)part(x-4.65,3.68+j*.282,z,.12,.26,7.14,j%2?'#c5af8b':'#dbc4a4',0,'box','shutter');
  for(let j=-2;j<=2;j++){
   fine(x-6.4,2.63,z+j*1.35,.6,.85,.6,'#a34832');
   if(Math.abs(j)===2){
    part(x-5.66,4.56,z+j*1.35,.59,1.01,.65,'#ff7141',0,'box','yatai');
    for(const h of [4.48,5.54])fine(x-5.66,h,z+j*1.35,.44,.14,.53,'#392c24');
   }
  }
  shopSign(x-6.31,6.96,z,['博多','焼鳥','屋台','おでん','ラーメン','餃子'][i%6],['#ba302d','#184b57','#974915'][i%3],-Math.PI/2,8.47,.19);
  labels.at(-1).userData.hours='yatai';

 }
 for(const [x,index] of [[-758,5],[-711,1],[-664,3]]){
  part(x,2,-15,15,9.1,12,'#beb5a5');
  rect(x,-15,16,13,metal,11.1,.39);
  for(const d of [-4,0,4])fine(x+d,8.05,-8.92,3,1.92,.16,glass);
  frontages.push({x,z:-9,w:15,side:1,fixed:index});
 }
 for(const x of [-734,-687]){
  fine(x,2,-15,19,7,13,'#ac6d50');fine(x,2,-8.3,16,4,.6,glass);
  for(let j=0;j<9;j++)fine(x+j*2-8,6,-8,2,.45,3,j%2?white:'#c64c39');
  shopSign(x,8,-7,x===-734?'喫茶':'本屋','#433f42');
 }
 trail([[-771,-2],[-710,-2],[-649,-2]],2.16,6,23);
 trail([[727,378],[739,405],[776,405],[788,414]],3.2,6,32);
 trail([[722,415],[745,415],[772,430]],3.2,5,20);
 const bank=Array.from({length:26},(_,i)=>{const z=-45+i*10;return [naka(z)+54,z]});
 trail(bank,2.79,0,39);
 for(let j=0;j<12;j++){
  const z=-35+j*15,x=naka(z)+68;
  seats.push([x-6.4,z,3.48,Math.PI/2,'yatai'],[x-6.4,z+1.35,3.48,Math.PI/2,'yatai']);
  fine(x-4,3.2,z,2,.25,6,metal);
  for(let i=-1;i<=1;i++)fine(x-4,3.5,z+i*1.4,1,.32,1,'#384345');
 }
 const ring=Array.from({length:33},(_,i)=>[178+45*Math.sin(i*Math.PI/16),76+45*Math.cos(i*Math.PI/16)]);
 trail(ring,3.7,5,34,'#eacdb0');
}else if(coast){
 promenade(-475,-131,3.3,28);promenade(-480,-492,6,9);promenade(-473,335,3,23);
 trail([[-494,-122],[-494,-52],[-479,-33],[-451,-33],[-451,-113]],3.5,5,38);
 trail([[-924,-353],[-735,-353],[-568,-353],[-423,-353],[-180,-353]],3.4,9,82,'#ba9165');
 trail([[-920,-343],[-185,-343]],3.45,4,12,'#96a59c',true);
 for(let i=0;i<120;i++)fine(-923+i*6,3.41,-353,.1,.03,9,'#876b50');
 for(let j=0;j<2;j++)for(let i=0;i<20;i++){
  const x=-505+j*60,z=-248+i*5.6;
  part(x,3,z,.42,4,.42,'#604231');
  winterTrees.push([x,3,z,7,i*1.73,false]);
  part(x,6,z,6,5,6,'#ffc4d5',0,'leaf','trees');
 }
 trail([[-475,-251],[-475,-145]],3.55,8,20);
 shopSign(-475,10,49.5,'FUKUOKA TOWER','#23546e',0,24);
 shopSign(-473,21,403,'福岡市博物館','#69574c',Math.PI,25);
 // Marizon's deck, access steps, rails and a promenade along the water.
 for(let i=0;i<10;i++)rect(-484,-358-i,22,1.05,'#b38b5e',2.4,1+i*.18);
 for(const side of [-1,1]){
  const x=-484+side*22;
  fine(x,5.97,-424,.17,.18,112,white);
  for(let z=-478;z<=-368;z+=5){
   fine(x,5,z,.15,1,.15,metal);
   part(x,0,z,1.2,1,1.2,'#5b5751');
   if((z+478)%20===0)streetLamp(x-side*1.4,z,5);
  }
  for(let i=0;i<6;i++)bench(-484+side*15,-380-i*17,5);
 }
 for(let i=0;i<120;i++)fine(-484,5.005,-367-i*.95,44,.025,.03,'#8c684a');
 const pier=trail([[-484,-368],[-484,-440],[-484,-480]],5.06,7,18,'#c89e6e');
 pier.marizon=true;
 for(let i=0;i<7;i++){
  const x=-556+i*24;
  fine(x,6,-490.8,5,5,.5,'#294854');
  for(const side of [-1,1])fine(x+side*6,10,-489.5,6,.28,3,'#e6cc9a');
  glow(x,9.7,-490,3,.19,1,'#ffd68f');
 }
 for(const side of [-1,1])for(let i=0;i<6;i++){
  const x=-484+side*(34+i*9);
  part(x,0,-559,1.5,1,1.5,'#514a43');
  fine(x,6,-564,.18,.91,.18,metal);glow(x,6.91,-564,.41,.31,.41,'#ffe1ac');
 }
 trail([[-896,-391],[-749,-391],[-623,-391],[-521,-391]],2.43,0,24).beach=true;
 for(let i=0;i<72;i++){
  const a=i*Math.PI/36;
  fine(519+165*Math.sin(a),6,-137+165*Math.cos(a),1,15,1,metal);
  glow(519+165*Math.sin(a),21,-137+165*Math.cos(a),2,1,2,'#ffdf98');
 }
 trail([[457,39],[580,39]],6.1,4,27);
}
const shopViews=window.addFukuokaShops({city:downtown,east,frontages,part,fine,sign:shopSign,trail,poolLight,clerks,labels,seats,venues});
if(!east)window.addFukuokaStreets({city:downtown,roads:roadCenters,streets,naka,height:deck.height,part,fine,glow,rect,trail,sign:shopSign,bench,tree});
const journeys=window.createFukuokaJourneys(paths,{area,naka,shops:shopViews,height:deck.height});
const shopLife=window.createFukuokaShopLife(venues);
const walkers=[];
for(const path of paths)for(let i=0;i<(path.shopService||path.terminalQueue?0:path.count);i++){
 const offset=(i+.2+.6*rand())*path.length/path.count;
 const speed=(i%2?-1:1)*(path.bike?4.8:1+rand()*.67);
 walkers.push(path.shrine?{
  path,offset:(i+.5)*path.length/path.count,speed:Math.sign(speed)*1.18
 }:{path,offset,speed});
}
// Camera stops are off the paths, away from lanterns, stairs and planters.
walkers.forEach((w,id)=>{w.journey=journeys(w.path,id)});
const rainWaits=new Map();
const photoSpots=[[188.8,-136.6,3.54],[195,-141,3.76],[163,-131.8,2.69],[161,-141.4,2.5]];
const crossing=east?null:window.createFukuokaCrossing(Math.floor(Math.random()*0xffffffff));
const crossers=24;
const crowd=new T.InstancedMesh(shapes.box,new T.MeshLambertMaterial(),(walkers.length*2+seats.length+crossers+1000)*9);
crowd.frustumCulled=false;scene.add(crowd);
const wheels=new T.InstancedMesh(new T.TorusGeometry(.37,.055,5,16),new T.MeshLambertMaterial({color:0x293842}),80);
wheels.frustumCulled=false;scene.add(wheels);
const clothes=['#284858','#be5341','#eab047','#f3ecd9','#466973','#647bbb','#d887a1'];
for(let i=0;i<crowd.count/9;i++){
 const shirt=i%11===0?'#354155':i%13===0?'#fbf5e9':clothes[i%7],pants=i%3?'#304055':'#a58469';
 ['#e7b896',shirt,pants,pants,shirt,shirt,i%4?'#392f2b':white,'#854428','#277890'].forEach((c,k)=>crowd.setColorAt(i*9+k,color.set(c)));
}
const wardrobe=crowd.instanceColor.array.slice();
const clip=new T.Matrix4(),screen=new T.Vector3();
const fountain=new T.InstancedMesh(shapes.box,new T.MeshBasicMaterial({color:0xbffbff}),24);
fountain.frustumCulled=false;scene.add(fountain);
const props=new T.InstancedMesh(shapes.box,new T.MeshLambertMaterial(),4800);
const shopSmoke=new T.InstancedMesh(new T.SphereGeometry(.5,6,4),new T.MeshLambertMaterial({color:0xc6c1b9,transparent:true,opacity:.21,depthWrite:false}),240);
shopSmoke.frustumCulled=false;scene.add(shopSmoke);
const umbrellas=new T.InstancedMesh(new T.ConeGeometry(.82,.5,10),new T.MeshLambertMaterial({side:T.DoubleSide}),1200);
for(const m of [props,umbrellas]){m.frustumCulled=false;scene.add(m)}
function pedestrians(viewer){
 const walked=transit.clock,hour=experience.hour;
 props.visible=umbrellas.visible=shopSmoke.visible=crowd.visible;
 shopSmoke.count=0;
 fountain.visible=downtown&&crowd.visible;
 if(fountain.visible){
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,beat=1-(walked*2%1);
   const h=4+3*Math.cos(a*3+walked*2)+beat**2*(i%3===0?13:6);
   fountain.setColorAt(i,color.setHSL((walked*.11+i/24)%1,.68,sky===0?.79:.59));
   obj.position.set(178+19*Math.sin(a),4+h/2,76+19*Math.cos(a));obj.rotation.set(0,0,0);
   obj.scale.set(.5,h,.5);obj.updateMatrix();fountain.setMatrixAt(i,obj.matrix);
  }
  fountain.instanceMatrix.needsUpdate=true;fountain.instanceColor.needsUpdate=true;
 }
 wheels.visible=crowd.visible;
 for(const lamp of signals)lamp.visible=crowd.visible;
 for(const mesh of shutters)mesh.visible=crowd.visible&&hour>=1&&hour<17;
 if(!crowd.visible)return;
 let wheel=0,visible=0;
 props.count=umbrellas.count=0;
 clip.multiplyMatrices(viewer.projectionMatrix,viewer.matrixWorldInverse);
 function person(id,x,z,y,a,stride,sitting=false,bike=false,role='',covered=false){
  const index=(Math.imul(id,7919)>>>0)%(wardrobe.length/27);
  screen.set(x,y+1,z).applyMatrix4(clip);
  if(Math.abs(screen.z)>1||Math.abs(screen.x)>1.09||Math.abs(screen.y)>1.15||
     (viewer.isPerspectiveCamera&&(viewer.position.x-x)**2+(viewer.position.z-z)**2<.84)){return}
  const sin=Math.sin(a),cos=Math.cos(a);
  crowd.instanceColor.array.set(wardrobe.subarray(index*27,index*27+27),visible*27);
  function piece(k,side,height,forward,w,h,d,tilt=0){
   if(!w){
    obj.position.set(0,-200,0);obj.scale.setScalar(.001);obj.updateMatrix();crowd.setMatrixAt(visible*9+k,obj.matrix);return;
   }
   obj.position.set(x+cos*side+sin*forward,y+height,z-sin*side+cos*forward);
   obj.scale.set(w,h,d);obj.rotation.set(tilt,a,0,'YXZ');obj.updateMatrix();crowd.setMatrixAt(visible*9+k,obj.matrix);
  }
  function prop(side,height,forward,w,h,d,paint,tilt=0,mesh=props){
   if(mesh.count>=mesh.instanceMatrix.count)return;
   obj.position.set(x+cos*side+sin*forward,y+height,z-sin*side+cos*forward);
   obj.scale.set(w,h,d);obj.rotation.set(tilt,a,0,'YXZ');obj.updateMatrix();
   mesh.setMatrixAt(mesh.count,obj.matrix);mesh.setColorAt(mesh.count++,color.set(paint));
  }
  if(bike){
   window.drawFukuokaBicycle(piece,prop,walked,id);
   for(const j of [-1,1]){
    obj.position.set(x+j*.66*sin,y+.36,z+j*.66*cos);
    obj.rotation.set(0,a+Math.PI/2,0,'YXZ');obj.scale.setScalar(.86);
    obj.updateMatrix();wheels.setMatrixAt(wheel++,obj.matrix);
   }
   visible++;return;
  }
  const base=sitting?.35:role==='bow'?.19:0;
  if(experience.rain&&!covered&&!bike&&!sitting&&role!=='inside'&&role!=='cook'&&role!=='shelter'){
   prop(.28,1.82,0,.042,1.19,.042,'#463b32');
   prop(.06,2.29,0,1,1,1,['#f6decd','#6486ac','#b4524d','#4a685d'][index%4],0,umbrellas);
  }
  if(viewer.isPerspectiveCamera&&(viewer.position.x-x)**2+(viewer.position.z-z)**2<900){
   const lean=role==='bow'?.33:0;
   for(const j of [-1,1]){
    prop(j*.084,1.66-base,.18+lean,.037,.045,.02,'#493e39');
    if(!sitting&&!bike)prop(j*.13,.085,-j*Math.sin(stride)*.37+.04,.2,.15,.31,'#322e2c');
   }
   prop(0,1.69-base,lean-.177,.365,.194,.06,index%4?'#392f2b':white);
  }
  if(['stock','prepare','handoff','delivery'].includes(role)){
   prop(0,.95,.39,.43,.34,.34,role==='delivery'?'#427c65':'#b99667');
   prop(0,1.125,.39,.39,.035,.29,'#d7bf93');
  }
  if(role==='clean'){
   prop(.25,.82,.4,.035,1.5,.035,'#ac9167',.28);
   prop(.25,.09,.61,.49,.07,.21,'#899fa0');
  }
  if(role==='eat'){
   prop(-.13,.84,.4,.28,.15,.28,'#e8dfc8');
   prop(-.13,.925,.4,.23,.028,.23,'#a36d38');
   for(const j of [-1,1])prop(.19+j*.018,1.05,.45,.018,.3,.018,'#c4a273',.85+stride*.1);
  }
  if(role==='pay')prop(.2,1.12,.32,.14,.025,.1,'#d3c9a5');
  if(role==='cook'){
   prop(0,1.96,0,.44,.18,.47,'#fff6e1');prop(0,1.07,.181,.376,.68,.048,'#ece4ce');
  }
  if(role==='luggage'){
   prop(.42,.36,-.23,.37,.56,.31,index%2?'#b55736':'#467587');
   for(const s of [-1,1]){
    prop(.42+s*.094,.76,-.23,.027,.31,.034,metal);
    prop(.42+s*.115,.06,-.23,.071,.11,.12,'#33363e');
   }
   prop(.42,.922,-.23,.26,.048,.066,'#443b36');
   prop(.375,.923,-.212,.109,.097,.115,'#e7b896');
  }
  if(role==='dog'){
   prop(.59,.57,.56,.03,.03,1.25,'#735e43',.35);
   prop(.58,.34,1.25,.29,.31,.66,'#b5793e');
   prop(.58,.53,1.54,.33,.32,.31,'#f9e5c9');
   for(const k of [-1,1])for(const j of [-1,1])prop(.58+k*.1,.16,1.25+j*.22,.09,.31,.11,'#91512d',stride*k*j);
  }
  const photo=role==='photo';
  const lift=photo?.5+.5*Math.sin(walked*.81+id*1.9):0;
  const phoneY=1.18+.29*lift,phoneZ=.44+.1*lift;
  if(photo){
   // The screen faces the photographer, held between both hands, clear of the face.
   prop(0,phoneY,phoneZ,.19,.33,.048,'#1d2734');
   prop(0,phoneY,phoneZ-.028,.161,.282,.014,'#8bc9dc');
   prop(.042,phoneY+.097,phoneZ+.029,.07,.074,.019,'#91a3ad');
  }
  if(role==='shopper')prop(.34,.73,.06,.23,.39,.2,'#ded3b6');
  if(role==='commuter'){
   prop(.38,.69,-.09,.17,.5,.43,'#3c3530');
   prop(.38,.99,-.09,.08,.11,.18,'#5c4f43');
  }
  if(index%11===0)prop(0,1.31-base,.18,.065,.34,.035,'#a03739');
  if(index%13===0&&role!=='cook')prop(0,1.84-base,.08,.42,.14,.45,'#dbad40');
  if(role==='delivery')prop(0,1.88,-.05,.46,.17,.45,'#3c8b75');
  piece(0,0,1.64-base,role==='bow'?.33:0,.35,.36,.35);piece(6,0,1.82-base,role==='bow'?.33:0,.38,.13,.39);
  piece(1,0,1.12-base,role==='bow'?.15:0,.46,.73,.34,role==='bow'?.59:0);
  for(const j of [-1,1]){
   piece(j<0?2:3,j*.13,sitting ? .29:.4,sitting ? .26:0,.19,.8,.21,sitting?-1.15:j*stride);
   if(['cook','stock','prepare','handoff','delivery','eat','pay','cashier','clean'].includes(role))piece(j<0?4:5,.29*j,1.27,.24,.16,.67,.156,-1.12+stride);
   else if(j===1&&role==='luggage')piece(5,.34,1.17,-.12,.137,.55,.15,.32);
   else if(photo){
    const elbowY=1.1+lift*.105;
    piece(j<0?4:5,j*.273,(1.4+elbowY)/2,.131,.145,.42,.15,-.76);
    const dy=phoneY-.048-elbowY,dz=phoneZ-.24;
    prop(j*.224,elbowY+dy/2,.24+dz/2,.123,Math.hypot(dy,dz)+.05,.117,'#e0ad87',Math.atan2(dz,dy));
    prop(j*.15,phoneY-.048,phoneZ,.15,.13,.122,'#e7b896');
   }else piece(j<0?4:5,j*.31,1.1-base,sitting?.22:0,.15,.64,.17,sitting?-.95:-j*stride);
  }
  piece(7,0,0,0,0,0,0);
  if(!sitting&&(photo||(!role&&index%5===1))){
   const bag=['#30485b','#435b50','#794632','#515061'][index%4];
   prop(0,1.132,-.264,.39,.47,.205,bag);
   prop(0,1.368,-.245,.31,.066,.16,bag);
   prop(0,1.058,-.384,.305,.193,.055,bag);
   prop(0,1.149,-.412,.274,.022,.019,'#acafa7');
   for(const d of [-1,1]){
    prop(.166*d,1.457,-.024,.054,.076,.395,bag);
    prop(.166*d,1.254,.173,.05,.416,.04,bag,-.07);
   }
  }
  piece(8,0,0,0,0,0,0);
  visible++;
 }
 // Separate the handful of visitors at junctions without testing the entire city.
 const visitors=[];
 for(const [id,walker] of walkers.entries()){
  let {path,offset,speed}=walker;
  const trip=walker.journey?.(walked,hour);
  if(trip?.hidden)continue;
  if(trip)path=trip.path;
  if(path.sheltered){
   if(experience.rain&&!rainWaits.has(id))rainWaits.set(id,{since:walked,at:walked-(walker.shelterDelay||0)});
   if(!experience.rain&&rainWaits.has(id)){
    walker.shelterDelay=(walker.shelterDelay||0)+walked-rainWaits.get(id).since;rainWaits.delete(id);
   }
  }
  const jog=!path.shrine&&id%9===0&&path.loop;
  const s=speed*(jog?1.65:1);
  if(hour<6&&id%5||hour>=22&&id%2)continue;
  const period=path.length*(path.loop?1:2);
  const pathTime=rainWaits.get(id)?.at??walked-(walker.shelterDelay||0);
  const phase=((offset+pathTime*s)%period+period)%period;
  const distance=path.loop?phase:path.length-Math.abs(path.length-phase);
  const span=path.spans.find(p=>p.start+p.size>=distance)||path.spans.at(-1);
  const t=(distance-span.start)/span.size,dir=(phase>path.length?-1:1)*Math.sign(s);
  const lane=dir*(path.shrine?(path.width===10?2.65:.87):path.bike?.8:Math.min((path.width||4)/2-.46,(path.width>=4||path.y===2.79?1.01:.46)+id%3*.28));
  const a=trip?trip.a:span.angle+(dir<0?Math.PI:0);
  let x=trip?trip.x+Math.cos(a)*.47:span.x+t*span.dx+Math.cos(span.angle)*lane;
  let z=trip?trip.z-Math.sin(a)*.47:span.z+t*span.dz-Math.sin(span.angle)*lane;
  if(path.shrine){
   for(const v of visitors){
    const dx=x-v.x,dz=z-v.z;
    if(Math.abs(dx)>1.12||Math.abs(dz)>1.12)continue;
    const d=Math.hypot(dx,dz);
    if(d<1.12){
     x+=d?dx*(1.12-d)/d:1.12;
     z+=d?dz*(1.12-d)/d:0;
    }
   }
   visitors.push({x,z});
  }
  const role=path.sheltered?'shelter':path.shrine?'visitor':path.y===2.33?'inside':trip?.purpose==='commute'?'commuter':trip?.purpose==='tourist'?'luggage':trip?.waiting?'shopper':id%7===0?'luggage':path.loop&&id%5===0?'dog':'';
  const gait=trip?.waiting||rainWaits.has(id)?0:Math.sin(walked*(jog?9:6)+id)*(jog?.68:.43);
  const y=path.y+((path.bridge||path.y===3.89||path.y===3.73)?deck.height(x,z):0);
  person(3*id,x,z,y,a,gait,false,path.bike,role);
  if(!trip&&!path.sheltered&&id%7===2&&path.width>=6&&hour>=6&&!path.bike&&!path.shrine){
   person(3*id+1,x+.82*Math.cos(a),z-.82*Math.sin(a),y,a,-gait);
   if(id%3===0&&path.width>=8)person(3*id+2,x+1.54*Math.cos(a),z-1.54*Math.sin(a),y,a,gait);
  }
 }
 const nearShop=(x,z)=>Math.abs(x-(viewer.isPerspectiveCamera?viewer.position.x:v.x))<(viewer.isPerspectiveCamera?210:v.width)&&Math.abs(z-(viewer.isPerspectiveCamera?viewer.position.z:v.z))<(viewer.isPerspectiveCamera?210:v.width);
 const activity=shopLife.step(walked,hour,nearShop,isOpen);
 for(const p of activity.people)person(p.id,p.x,p.z,p.y,p.a,p.walking?Math.sin(walked*6+p.id)*.4:p.role==='eat'?.13*Math.sin(walked*1.8+p.id):.06,p.sitting,false,p.role,p.covered);
 for(const item of activity.items){
  if(props.count>=props.instanceMatrix.count)break;
  obj.position.set(item.x,item.y,item.z);obj.rotation.set(0,0,0);obj.scale.set(item.w,item.h,item.d);obj.updateMatrix();props.setMatrixAt(props.count,obj.matrix);props.setColorAt(props.count++,color.set(item.color));
 }
 for(const puff of activity.smoke){
  if(shopSmoke.count>=240)break;
  obj.position.set(puff.x,puff.y,puff.z);obj.rotation.set(0,0,0);obj.scale.setScalar(puff.size);obj.updateMatrix();shopSmoke.setMatrixAt(shopSmoke.count++,obj.matrix);
 }
 upload(shopSmoke);
 for(const [id,seat] of seats.entries()){
  const [x,z,y,a,hours]=seat;
  if(seat.venue!==undefined||hours&&!isOpen(hours,hour))continue;
  person(16000+id,x,z,y-.43,a,0,true);
 }
 for(const [x,z,y,a,q,id] of transit.passengers)person(19000+id,x,z,y,a,q===1?0:Math.sin(q*41)*.42,false,false,id%3?'':'luggage');
 for(const p of transit.transfers?.actors||[])person(p.id,p.x,p.z,p.y,p.a,p.walking?Math.sin(p.walked*6+p.id)*.42:0,false,false,p.role,p.x>785&&p.y<8);
 if(downtown){
  for(let j=0;j<12;j++){
   const z=-35+j*15;
   if(hour>=17||hour<1){
    const x=naka(z)+68;
    const dz=Math.sin(walked*.65+j)*1.27;
    person(17100+4*j,x-2.86,z+dz,2.73,-Math.PI/2,Math.cos(walked+j)*.22,false,false,'cook');
    person(17101+4*j,x+1.26,z-dz,2.73,Math.PI/2,.1,false,false,'cook');
    if(j%3)person(17102+4*j,x-8.83,z+2.75,2.8,1.57,0);
   }
  }
  for(let j=-2;j<=2;j++)person(17200+j,177+j*1.54,-156+.23*(j%2),2.6,Math.PI,0,false,false,Math.sin(walked*1.7+j)>.46?'bow':'visitor');
  for(const [i,[x,z,angle]] of photoSpots.entries())
   person(17215+i,x,z,2.6,angle,0,false,false,'photo');
  if(hour>=11&&hour<14)for(let i=0;i<9;i++)person(17230+i,-733+i*.8,-5.8,2.16,Math.PI,0);
 }else if(coast){
  if(hour>=16&&hour<18||hour>=20&&hour<22)for(let i=0;i<60;i++){
   const progress=(walked*.036+i*.151)%1,dir=hour>=20?1:-1;
   person(17300+i,460+i%20*6,38+dir*(progress-.5)*28,6.1,dir>0?0:Math.PI,Math.sin(walked*6+i)*.44);
  }
  for(let i=0;i<5;i++)person(17400+i,-498+i*6.3,-482+i%3*1.6,6,Math.PI+(i-2)*.13,0,false,false,i%2?'visitor':'photo');
 }
 const lights=network.lights(walked),green=lights.walk;
 const signal=(prefix,state)=>{
  for(const [i,lamp] of ['green','amber','red'].entries()){
   materials[prefix+lamp+'-box'].emissive.set(i===state?[0x31efa4,0xffad16,0xff3c20][i]:0);
  }
 };
 for(const channel of lightChannels)signal(channel,lights[channel]);
 signals.forEach((lamp,i)=>lamp.material.color.set(i%2?(green?'#362a2a':'#ff4333'):(green?'#35ff9d':'#163433')));
 crossing?.(walked,(p,x,z,a,stride)=>{
  person(p.id+21000,crossX+x,crossZ+z,3.87,a,stride,false,false,p.bag?'luggage':'');
 });
 crowd.count=visible*9;wheels.count=wheel;
 for(const m of [props,umbrellas,crowd,wheels])upload(m);
}

// Generate repeatable detail maps once, independently from the district layout.
let noiseSeed=9123;
function noise(){noiseSeed=(Math.imul(noiseSeed,1664525)+1013904223)>>>0;return noiseSeed/4294967296}
function pattern(paint){
 const tile=document.createElement('canvas');tile.width=tile.height=256;
 paint(tile.getContext('2d'));
 const texture=new T.CanvasTexture(tile);
 texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.anisotropy=4;return texture;
}
function ground(kind,period){
 const map=pattern(ctx=>{
  ctx.fillStyle='#f5f5f5';ctx.fillRect(0,0,256,256);
  for(let i=0;i<13000;i++){
   ctx.fillStyle=noise()<.5?'#ffffff77':'#34372820';
   ctx.fillRect(noise()*256,noise()*256,kind==='water'?noise()*24:2,kind==='grass'?4:1);
  }
  if(kind==='paving')for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32){
   ctx.fillStyle=noise()>.5?'#ffffff44':'#52473c0a';ctx.fillRect(x,y,32,32);
   ctx.strokeStyle='#61574831';ctx.strokeRect(x,y,32,32);
  }
 });
 const material=new T.MeshStandardMaterial({map,roughness:kind==='water' ? .35 : .96});
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
   '#include <uv_vertex>\n vMapUv=(instanceMatrix*vec4(position,1.)).xz/'+period.toFixed(1)+';');
 };
 material.customProgramCacheKey=()=>kind;
 return material;
}
const surfaces={grass:ground('grass',11),paving:ground('paving',14),water,sand:ground('sand',7)};
const rainStreets=window.createFukuokaRainStreets({T,scene,paths,lights:poolsOfLight,height:deck.height,upload});
for(const mat of [surfaces.paving,...wetMaterials])rainStreets.surface(mat);
if(east){
 fieldMaterial.map=pattern(ctx=>{
  ctx.fillStyle='#f5f5f5';ctx.fillRect(0,0,256,256);
  ctx.fillStyle='#e7ebe2';ctx.fillRect(0,0,128,256);
  for(let i=0;i<9800;i++){
   ctx.fillStyle=noise()<.45?'#ffffff44':'#1d260d15';
   ctx.fillRect(noise()*256,noise()*256,1,1+noise()*4);
  }
 });
 // World-scale diamond mesh. Fade to fine gauze at distance instead of aliasing.
 const chain=surfaces.chain=new T.MeshLambertMaterial({transparent:true,depthWrite:false});
 chain.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vWire;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vWire=position.zy*vec2(length(instanceMatrix[2].xyz),length(instanceMatrix[1].xyz));
  `);
  shader.fragmentShader='varying vec2 vWire;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 net=vec2(vWire.x+vWire.y,vWire.x-vWire.y)/.18;
   vec2 aa=max(fwidth(net),vec2(.001));
   vec2 wire=1.-smoothstep(vec2(.03),.05+aa,abs(fract(net)-.5));
   diffuseColor.a=mix(max(wire.x,wire.y)*.84,.29,smoothstep(.12,.7,max(aa.x,aa.y)));
  `);
 };
}
// A continuous strip with shared mitered edges replaces the overlapping
// rectangles and discs. Keep paving UVs fixed in world space through bends.
function drawPaths(){
 const vertices=[],colors=[],uv=[],indices=[];
 function vertex(x,y,z,tint){
  vertices.push(x,y,z);colors.push(tint.r,tint.g,tint.b);uv.push(x/14,z/14);
 }
 for(const {spans,width,tint,y:base,loop,airportPath} of paths){
  if(!width||!spans.length)continue;
  const top=new T.Color(tint),side=top.clone().multiplyScalar(.79);
  for(let i=0;i<=spans.length;i++){
   const prev=spans[i-1]||(loop?spans.at(-1):spans[0]);
   const next=spans[i]||(loop?spans[0]:prev);
   const x=spans[i]?.x??prev.x+prev.dx,z=spans[i]?.z??prev.z+prev.dz;
   // Bisect the corner and limit the miter at very tight turns.
   const dx=prev.dz/prev.size+next.dz/next.size,dz=-prev.dx/prev.size-next.dx/next.size;
   const len=Math.hypot(dx,dz),scale=width/Math.max(len*len,len*1.3,.01);
   const ox=dx*scale,oz=dz*scale,k=vertices.length/3;
   const y=base+(airportPath==='east'?deck.height(x,z):0);
   vertex(x+ox,y,z+oz,top);vertex(x-ox,y,z-oz,top);
   for(const d of [1,-1]){
    vertex(x+d*ox,y,z+d*oz,side);vertex(x+d*ox,y-.19,z+d*oz,side);
   }
   if(i){
    indices.push(k-6,k-5,k,k-5,k+1,k);
    indices.push(k-4,k+2,k-3,k-3,k+2,k+3,k-2,k-1,k+4,k-1,k+5,k+4);
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geo.setIndex(indices);geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:surfaces.paving.map,vertexColors:true,side:T.DoubleSide,roughness:.94}));
 rainStreets.surface(mesh.material);
 mesh.receiveShadow=true;scene.add(mesh);
}
drawPaths();
const canopy=pattern(ctx=>{
 // Small irregular boughs with lit tips and a shaded interior.
 for(let i=0;i<132;i++){
  const angle=noise()*Math.PI*2,r=Math.sqrt(noise())*(84+12*Math.cos(7*angle)+9*Math.sin(11*angle));
  const x=128+Math.cos(angle)*r,y=128+Math.sin(angle)*r;
  const shade=133+noise()*86+(128-y)*.46+(128-x)*.17;
  for(let k=0;k<48;k++){
   const dx=noise()*38-19,dy=noise()*36-18;
   const value=Math.max(34,Math.min(255,Math.round(shade+noise()*48-dy*2-Math.abs(dx))));
   ctx.fillStyle='rgb('+value+','+value+','+value+')';
   ctx.beginPath();ctx.ellipse(x+dx,y+dy,1.3+noise()*2.3,5+noise()*7,angle+noise()-.5,0,Math.PI*2);ctx.fill();
  }
 }
});
const branches=new T.MeshLambertMaterial({map:canopy,alphaTest:.36});
// Face each cluster toward the camera, even in plan view. The solid proxy still casts shadows.
branches.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader
  .replace('#include <defaultnormal_vertex>','vec3 transformedNormal=normalize(mat3(viewMatrix)*vec3(-.2,1.,-.1));')
  .replace('#include <project_vertex>',`
   vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
   mvPosition.xy+=mat2(instanceMatrix)*position.xy;
   gl_Position=projectionMatrix*mvPosition;
  `);
};
const foliage=[];
const crowns=batches['trees-leaf'];
// A single solid crown per tree is enough for distant views and for the shadow map.
const proxyIds=[];
batches['trees-leaf']=crowns.flatMap(([x,y,z,w,h,d,c,a],id)=>{
 if(id<treeCrowns&&id%3)return [];
 proxyIds.push(id);
 return [[x,y-.11*h,z,w*1.35,h*1.24,d*1.35,c,a]];
});
const sections=new Map();
crowns.forEach(([x,,z],i)=>{
 const key=Math.floor(x/310)+','+Math.floor(z/310);
 if(!sections.has(key))sections.set(key,[]);
 sections.get(key).push(i);
});
const plane=new T.PlaneGeometry(1,1);
for(const indices of sections.values()){
 const mesh=new T.InstancedMesh(plane,branches,indices.length);
 indices.forEach((id,j)=>{
  const [x,y,z,w,h,d,c,a]=crowns[id];
  obj.position.set(x,y,z);obj.scale.set(w*(1.3+.15*Math.sin(a)),h*(1.34+.19*Math.cos(a)),d);
  obj.rotation.set(0,0,.57*Math.sin(a));
  obj.updateMatrix();mesh.setMatrixAt(j,obj.matrix);mesh.setColorAt(j,color.set(c).multiplyScalar(1.24));
 });
 mesh.receiveShadow=true;scene.add(mesh);foliage.push({mesh,indices});
}
obj.rotation.set(0,0,0);
const windowMap=pattern(ctx=>{
 const gradient=ctx.createLinearGradient(0,0,0,256);gradient.addColorStop(0,'#fafafa');gradient.addColorStop(.6,'#b9c3cf');gradient.addColorStop(1,'#75849b');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
 for(let i=0;i<4;i++){
  ctx.fillStyle=i%2?'#dce6f12e':'#28426122';ctx.fillRect(i*64,0,64,256);
  ctx.fillStyle='#303f49';ctx.fillRect(i*64,0,4,256);
  ctx.fillStyle='#e5ecea';ctx.fillRect(i*64+4,0,2,256);
 }
 ctx.fillStyle='#41505b';ctx.fillRect(0,0,256,12);ctx.fillRect(0,244,256,12);
});
// Repeat the window bays by wall length, keeping the floor height fixed on small lots.
const bays=pattern(ctx=>{
 ctx.fillStyle='#faf7ef';ctx.fillRect(0,0,256,256);
 for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const x=i*64,y=j*64;
  ctx.fillStyle='#a5a5a2';ctx.fillRect(x+6,y+12,52,38);
  ctx.fillStyle=pick(['#5c798d','#384f5f','#71919e','#425f71']);ctx.fillRect(x+8,y+14,48,31);
  ctx.fillStyle='#d8d8ce';ctx.fillRect(x+31,y+14,2,31);
  ctx.fillStyle='#686865';ctx.fillRect(x+6,y+46,52,3);
 }
});
// One reusable tapered branch network per deciduous tree. The trunk remains
// in the normal city batch. Snow only covers the top of each evergreen tier.
function winterCrown(){
 const vertices=[];
 function limb(a,b,r){
  const axis=b.clone().sub(a).normalize();
  const cross=axis.clone().cross(new T.Vector3(0,0,1)).normalize();
  const up=axis.clone().cross(cross);
  const corner=(p,k,size)=>p.clone().addScaledVector(cross,Math.cos(k*2.094395)*size).addScaledVector(up,Math.sin(k*2.094395)*size);
  for(let i=0;i<3;i++){
   const l=corner(a,i,r),m=corner(a,i+1,r),n=corner(b,i,r*.33),o=corner(b,i+1,r*.33);
   for(const p of [l,m,n,n,m,o])vertices.push(p.x,p.y,p.z);
  }
 }
 const v=(x,y,z)=>new T.Vector3(x,y-.5,z);
 limb(v(0,.45,0),v(.025,.97,0),.024);
 for(let j=0;j<7;j++){
  const a=j*2.4,h=.36+j*.066,r=.31-j*.018;
  const point=(d,y,t)=>v(d*Math.sin(t),y,d*Math.cos(t));
  const elbow=point(r*.62,h+.18,a);
  limb(v(0,h,0),elbow,.016);
  limb(elbow,point(r,h+.34,a+.32),.009);
  limb(elbow,point(r*.84,h+.38,a-.39),.007);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
 return geo;
}
shapes.bough=winterCrown();
for(const [x,y,z,h,a,pine] of winterTrees){
 if(!pine){
  part(x,y,z,h,h,h,'#765743',a,'bough','winter');
  continue;
 }
 for(let k=0;k<3;k++){
  const w=h*(.72-.14*k),base=y+h*(.29+.18*k);
  part(x,base,z,w,h*.42,w,'#28594c',a,'cone','winter');
  part(x,base+h*.115,z,w*.78,h*.32,w*.78,'#edf6fa',a,'cone','winter');
 }
}
const winterMeshes=[],beachFurniture=[];
const meshes={},levels=[],materials={};
for(const [key,items] of Object.entries(batches)){
 const [kind,shape]=key.split('-');
 const level=(['fine','lights','reflection','shutter','market','diner','yatai','cafe','gyudon','pub'].includes(kind)||/^(ns|ew|exit|crossing)(red|green|amber)$/.test(kind))?2:kind==='trim'?1:0;
 const mat=materials[key]=surfaces[kind] || new T.MeshStandardMaterial({roughness:.83});
 if(kind==='city')rainStreets.surface(mat);
 if(kind==='homes'||kind==='windows'&&shape==='box'){
  const homes=kind==='homes';
  mat.map=homes?bays:windowMap;
  // Stable per-window lighting. Only the glazing emits light, never the walls or roof.
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 vBay;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    float across=mix(dims.x,dims.z,abs(normal.x));
    vec2 repeatCount=vec2(max(2.,floor(across/3.8+.5)),max(1.,floor(dims.y/4.+.5)));
    vBay=vec3(uv*repeatCount+floor(instanceMatrix[3].xz*3.0+instanceMatrix[3].y),abs(normal.y));
    vMapUv=${homes?'uv*repeatCount*.25':'uv*vec2(repeatCount.x*.25,1.)'};
   `);
   shader.fragmentShader='varying vec3 vBay;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    vec2 cell=floor(vBay.xy);
    float pick=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
    vec2 pane=fract(vBay.xy);
    float lit=${homes?'step(.18,pane.x)*step(pane.x,.82)*step(.18,pane.y)*step(pane.y,.69)':'step(.06,pane.x)*step(.07,pane.y)*step(pane.y,.93)'};
    totalEmissiveRadiance*=lit*step(.68,pick)*(1.-step(.4,vBay.z))*
      mix(vec3(1.,.71,.45),vec3(.54,.72,1.),step(.94,pick));
   `);
  };
  mat.customProgramCacheKey=()=>kind+'-night';
 }
 // Independent bounds let Three cull whole blocks on close approaches.
 const tiles=new Map();
 for(const row of items){
  const size=level===2?270:level===1?370:680;
  const id=(level||kind==='homes'||kind==='city'||kind==='winter'||kind==='grass'||kind==='windows'||kind==='signs')?
   Math.floor(row[0]/size)+','+Math.floor(row[2]/size):'all';
  if(!tiles.has(id))tiles.set(id,[]);
  tiles.get(id).push(row);
 }
 for(const rows of tiles.values()){
  const mesh=new T.InstancedMesh(shapes[shape],mat,rows.length);
  rows.forEach(([x,y,z,w,h,d,c,a,slope=0],i)=>{
   obj.position.set(x,y,z);obj.rotation.set(0,a,slope);obj.scale.set(w,h,d);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(c));
  });
  mesh.castShadow=!level&&kind!=='chain'&&kind!=='windows'&&kind!=='summer';mesh.receiveShadow=true;scene.add(mesh);meshes[key]=mesh;
  if(kind==='winter')winterMeshes.push(mesh);
  if(kind==='summer')beachFurniture.push(mesh);
  if(level)levels.push([mesh,level,kind]);
  if(kind==='shutter')shutters.push(mesh);
 }
}
let previousLevel=-1;
function details(width){
 const level=lightMode?0:width<610?2:width<1480?1:0;
 if(level===previousLevel)return;
 previousLevel=level;
 for(const [mesh,min,kind] of levels)mesh.visible=level>=min&&(kind!=='reflection'||sky===2);
 for(const {mesh} of foliage)mesh.visible=!winter&&level>0;
 for(const mesh of winterMeshes)mesh.visible=winter;
 for(const mesh of beachFurniture)mesh.visible=!winter&&level>0;
 const proxy=materials['trees-leaf'];
 proxy.colorWrite=proxy.depthWrite=level===0;
 for(const pane of glassPanels)pane.visible=level===2;
 for(const label of labels)label.visible=level===2;
 crowd.visible=level===2;

 canvas.dataset.detail=String(level);
}
const shadow=new T.Mesh(new T.PlaneGeometry(15800,14800),new T.ShadowMaterial({opacity:.2}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=-92;shadow.receiveShadow=true;scene.add(shadow);
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
// Update only the active prefix of each reusable instance buffer.
function upload(mesh){
 if(!mesh.count)return;
 for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
  if(!attr)continue;
  attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true;
 }
}
const transit=window.createFukuokaTransit({T,scene,city:downtown,airport,streets,roads:roadCenters,naka,clamp,upload,height:deck.height});
let sky=0,active=0,running=true,speed=1,walk=false,clock=0,stamp=0;
let target={},v={},shopFocus=null;
const stops=east?[
 ['전경',3250,0,450,5350,-.22,.83],
 ['하카타역 동쪽',1370,12,226,460,-.41,.69],
 ['후쿠오카공항',3943,0,449,3760,-1.05,.91],
 ...airport.views.filter(([name])=>name==='공항 국제선'||name==='공항 국내선'),
 ['위에서',3250,0,450,4650,0,1.566]
]:downtown?[
 ['전경',0,0,0,2810,-.44,.74],['하카타역',806,25,418,458,-1.31,.74],
 ['캐널시티',181,20,76,375,-1,.74],['구시다 신사',177,8,-159,210,-.25,.64],
 ['나카스',-238,14,16,420,.34,.74],['텐진',-511,22,-151,455,-.3,.57],
 ['위에서',0,0,0,2390,0,1.566]
]:[['전경',0,0,0,2700,-.46,.71],['타워',-475,106,18,356,-.65,.37],['모모치 해변',-485,15,-510,348,2.65,.58],['돔',519,28,-137,544,.64,.62],['박물관',-474,12,421,324,2.77,.5],['위에서',0,0,0,2390,0,1.566]];
function fit(){
 const ratio=innerWidth/innerHeight;
 if(east&&active===0)return Math.max(1,ratio*.78);
 if(east&&active===2)return Math.max(1,ratio*.46);
 if(east&&active===stops.length-1)return Math.max(1,ratio*.88);
 return Math.max(1,(active===0? .84 : active===stops.length-1?.8: .85)*ratio)*(innerWidth<730&&active===0?1.05:1)
}
function resize(){resolution();renderer.setSize(innerWidth,innerHeight);if(active>=0)target.width=stops[active][4]*fit()}
function group(id,names,fn){
 names.forEach((name,i)=>{const b=document.createElement('button');b.innerHTML=name;b.onclick=()=>fn(i);$(id).append(b)})
}
function mark(id,n){[...$(id).children].forEach((b,i)=>{b.classList.toggle('on',n===i);b.setAttribute('aria-pressed',String(n===i))})}
function focus(i){
 shopFocus=null;
 active=i;mark('#places',i);const [,x,y,z,width,a,p]=stops[i];
 target={x,y,z,width:width*fit(),a,p};
 $('#places').children[i].scrollIntoView?.({block:'nearest',inline:'nearest'});
 if(!coast)$('#actual-map').href='https://www.openstreetmap.org/#map='+(i===0||i===stops.length-1?east?13:15:east&&i===2?14:16)+'/'+(33.59-z/110920).toFixed(5)+'/'+(130.408+x/92800).toFixed(5);
 if(v.a!==undefined)target.a=v.a+Math.atan2(Math.sin(a-v.a),Math.cos(a-v.a));
 clock=0;tip.textContent=walk?stops[i][0]+'　·　'+(east?['','미카사강으로 향하는 동쪽 거리','두 활주로와 관제탑','국제선 출발·도착층','국내선 출발·도착층']:downtown?['','역 광장과 철도 승강장','운하를 감싸는 상업 지구','하카타의 신사와 도리이','나카강 포장마차 거리','아크로스 후쿠오카와 중앙공원']:['','높이 234m의 삼각형 전망 타워','바다 위의 마리존','개폐식 지붕의 야구장','후쿠오카시 박물관과 수공간'])[i]:'';
}
function stop(){experience.exit();walk=false;$('#guide').textContent='건축 산책　›';tip.textContent=''}
group('#places',stops.map(s=>s[0]),i=>{stop();focus(i)});
group('#season',['봄','여름','가을','겨울'].map(s=>'<b></b>'+s),i=>{
 mark('#season',i);
 season=i;winter=i===3;
 tide.winter.value=Number(winter);
 previousLevel=-1;renderer.shadowMap.needsUpdate=true;
 if(fieldMaterial)fieldMaterial.color.set(winter?'#c3ccbd':'#93a673');
 surfaces.grass.color.set(winter?'#d7e2da':'#ffffff');
 if(winter)return;
 const mesh=meshes['trees-leaf'];
 function tint(j){
  const c=crowns[j][6];
  return color.set(i===0?c:i===1?leaves[Math.floor(j/3)%6]:['#b64526','#eba136','#c06524','#8c873e','#c09324'][Math.floor(j/3)%5]);
 }
 proxyIds.forEach((id,j)=>mesh.setColorAt(j,tint(id)));
 mesh.instanceColor.needsUpdate=true;
 for(const section of foliage){
  section.indices.forEach((id,j)=>{
   section.mesh.setColorAt(j,tint(id).multiplyScalar(1.24));
  });
  section.mesh.instanceColor.needsUpdate=true;
 }
});
// Soft local pools cost one draw call per opening schedule. No per-lamp shadows.
const falloff=pattern(ctx=>{
 const g=ctx.createRadialGradient(128,128,0,128,128,128);
 g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.45,'rgba(255,255,255,.36)');g.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
});
const illumination=[];
for(const kind of new Set(poolsOfLight.map(p=>p.kind))){
 const lights=poolsOfLight.filter(p=>p.kind===kind);
 const material=new T.MeshBasicMaterial({map:falloff,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const mesh=new T.InstancedMesh(plane,material,lights.length);
 lights.forEach(({x,y,z,w,d,shade},i)=>{
  obj.position.set(x,y,z);obj.rotation.set(-Math.PI/2,0,0);obj.scale.set(w,d,1);
  obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(shade));
 });
 scene.add(mesh);illumination.push({kind,mesh});
}
let lastLighting='';
function isOpen(kind,hour){
 if(kind==='gyudon')return hour>=5||hour<2;
 if(kind==='pub')return hour>=17||hour<2;
 if(kind==='yatai')return hour>=17||hour<1;
 if(kind==='diner')return hour>=10||hour<1;
 if(kind==='cafe')return hour>=7&&hour<21;
 return true;
}
const shopLighting=['yatai','diner','cafe','market','gyudon','pub','taxiway'];
function lighting(hour){
 const late=hour<5;
 const stamp=[sky,late,lightMode,...shopLighting.map(kind=>isOpen(kind,hour))].join('/');
 if(stamp===lastLighting)return;
 lastLighting=stamp;
 const active=kind=>isOpen(kind,hour);
 for(const {kind,mesh} of illumination){
  mesh.visible=sky!==0&&active(kind)&&!lightMode;
  mesh.material.opacity=sky===2?.42:.18;
 }
 for(const kind of ['homes','windows']){
  const m=materials[kind+'-box'];
  m.emissiveIntensity=sky===2?(late?.13:.53):sky===1?.18:0;
 }
 for(const kind of shopLighting){
  const m=materials[kind+'-box'];
  if(m)m.emissiveIntensity=sky===0?0:active(kind)?(sky===2?.84:.36):0;
 }
 for(const label of labels){
  const m=label.material;
  m.color.setScalar(sky===0?1:label.userData.hours&&!active(label.userData.hours)?.055:sky===2?.58:.82);
 }
}
function skyAt(i,condition){
 sky=i;previousLevel=-1;mark('#sky',i);
 sun.position.set(...[[-900,1800,-700],[-1900,680,500],[550,1200,-1700]][i]);sun.color.set([0xfff3df,0xffad68,0x98c5ff][i]);sun.intensity=[2.05,1.75,.2][i];ambient.intensity=[1.65,.93,.26][i];ambient.color.set([0xf2fbff,0xffcfa4,0x789cdf][i]);
 if(east)sun.position.multiplyScalar(2).add(sun.target.position);
 ambient.groundColor.set(i===2?0x263246:0xffe3d5);
 materials['homes-box'].emissive.set(0xffdbac);
 materials['windows-box'].emissive.set(0xffe3c5);
 materials['lights-box'].emissive.set([0,0x885322,0xffbd71][i]);
 for(const kind of shopLighting){
  const m=materials[kind+'-box'];
  if(m)m.emissive.set(kind==='market'?0xe7f8ff:kind==='taxiway'?0x568aff:kind==='pub'?0xff642c:kind==='gyudon'?0xffdfad:0xffad55);
 }
 if(east)materials['beacons-box'].emissive.set([0,0x766331,0xffdc8c][i]);
 if(coast)meshes['windows-tri'].material.emissive.set([0,0x452630,0x173557][i]);
 document.body.style.background=['','radial-gradient(ellipse at 40% 70%,#ffdeaa,#d5a396 60%,#868ba1)','radial-gradient(ellipse,#14233a,#050b15)'][i];
 if(condition!=='clear'){
  sun.intensity*=condition==='rain'?.34:.61;
  ambient.color.lerp(color.set('#adc4d0'),.39);
  document.body.style.background=i===2?'#182539':condition==='rain'?'#8298a7':'#b6c4ca';
 }
 $('#scale').style.color=i===2?'white':'';
 renderer.shadowMap.needsUpdate=true;
}
function play(){running=true;$('#play').textContent='Ⅱ'}
const experience=window.createCityExperience({T,scene,city:downtown,east,paths,transit,height:deck.height,skyAt,manual,focus,play,wake,clamp,view:()=>v});
group('#sky',['☀ 낮','☼ 노을','☾ 밤'],i=>experience.choose([780,1080,1260][i]));
experience.clock();mark('#season',0);focus(east&&window.location?.hash==='#airport'?2:0);v={...target};resize();addEventListener('resize',resize);
$('#guide').onclick=()=>{if(walk){stop();return}experience.exit();play();walk=true;$('#guide').textContent='산책 종료　×';focus(1)};
const quality=$('#quality');
function syncQuality(){
 quality.setAttribute('aria-pressed',String(lightMode));
 quality.classList.toggle('on',lightMode);
 quality.textContent=lightMode?'경량 켜짐':'경량';
}
syncQuality();
quality.onclick=()=>{
 if(!walk)tip.textContent="";
 lightMode=!lightMode;previousLevel=-1;resolution();syncQuality();
 try{localStorage.setItem("city-light",String(Number(lightMode)))}catch{/* session only */}
};
$('#info').onclick=()=>$('dialog').showModal();
$('#play').onclick=()=>{running=!running;$('#play').textContent=running?'Ⅱ':'▶'};
$('#speed').onclick=()=>{speed=speed===4?1:speed*2;$('#speed').textContent=speed+'×'};
const closeups=east?[...airport.views]:downtown?[
 ['텐진 상점가',-711,5,-9,112,.03,.4],
 ['나카스 야타이',naka(10)+64,4.12,10,34,-1.3,.23],
 ['하카타역 광장',739,4,358,104,-.44,.87],
 ['캐널시티 분수',178,5,76,157,-1,.86],
 ['횡단보도',crossX,4,crossZ,79,.3,.76]
]:[
 ['해변 데크',-718,4,-354,121,2.96,.56],
 ['벚꽃길',-475,5,-189,104,.55,.72],
 ['타워 광장',-475,4,-42,109,-.8,.62],
 ['횡단보도',crossX,4,crossZ,79,.35,.8]
];
function addShopView(index,name){
 const lot=shopViews.get(index);
 if(lot)closeups.push([name,lot.x,(lot.y??2)+2.62,lot.z+lot.side*2.3,21,lot.side>0?.09:Math.PI+.09,.21,lot]);
}
if(!coast)shopTypes.forEach((name,i)=>addShopView(6+i,name));
for(const [index,name] of [[10,'요시노야'],[11,'스키야'],[12,'마츠야'],[13,'야요이켄'],[0,'이자카야'],[3,'야키토리집']])addShopView(index,name);
const picker=$('#street');
if(!east)closeups.push(
 [downtown?'나카강 다리':'해안 다리',deck.main.x,8,deck.main.z,downtown?184:137,.21,.33],
 [downtown?'나카스 이자카야 거리':'모모치 식당가',downtown?-188:-904,7,downtown?-120:-195,105,.055,.59]
);
if(downtown)closeups.push(
 ['신칸센 승강장',966,14,425,203,.94,.58],
 ['나카강 선착장',naka(175)+38,4,175,65,-.77,.69],
 ['야마카사 장식',214,9,-106,54,.32,.53],
 ['구시다 신사 참배길',177,10,-148,104,-.12,.7],
 ['텐진 중앙공원',-490,5,-103,144,-.27,.76]
);
else if(coast)closeups.push(['마리존 부두',-484,6,-443,148,.48,.58],['모모치 물가',-714,2,-405,122,-2.75,.48],['해양 스포츠',257,3,-548,380,.3,.67],['해변 예식장',-484,16,-526,128,-.1,.56],['박물관 산책로',-475,6,204,308,.13,.89]);
if(downtown)closeups.push(
 ['야타이 보행로',naka(42)+55,4,42,88,-.95,.83],
 ['버스 승강장',724,6,network.bays[0].z,147,-1.38,.99],
 ['택시 승강장',724,6,network.bays[1].z,143,-1.38,.99],
 ['하카타 한큐 · KITTE',771,27,519,208,-2.14,.68],
 ['역 환승 통로',878,8,290,305,-.8,.55]
);
closeups.forEach(([label],i)=>{
 const option=document.createElement('option');option.value=String(i);option.textContent=label;picker.append(option);
});
picker.onchange=()=>{
 if(picker.value==='')return;
 const [,x,y,z,width,a,p,lot]=closeups[Number(picker.value)];
 shopFocus=lot||null;
 manual();target={x,y,z,width:width*Math.max(1,innerWidth/innerHeight*.72),a,p};
 if(lightMode)tip.textContent="보행자와 상점은 경량 모드를 끄면 보여요.";
 picker.value='';wake();
};
function manual(){stop();active=-1;mark('#places',-1)}
function zoom(f){manual();target.width=clamp(target.width*f,shopFocus?12:26,east?Math.max(7050,5600*innerWidth/innerHeight):6500)}
$('#plus').onclick=()=>zoom(.65);$('#minus').onclick=()=>zoom(1.54);
$('#north').onclick=()=>{manual();target.a=Math.round(v.a/(Math.PI*2))*Math.PI*2};
canvas.onwheel=e=>{e.preventDefault();if(experience.walking)return;zoom(Math.exp(clamp(e.deltaY,-220,220)*.0018))};
canvas.oncontextmenu=e=>e.preventDefault();
const pts=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>pts.delete(e.pointerId);
canvas.onpointermove=e=>{
 const prev=pts.get(e.pointerId);if(!prev)return;
 let dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;pts.set(e.pointerId,e);
 if(experience.walking){experience.turn(dx,dy);wake();return}
 manual();
 if(pts.size>1||e.buttons===2||e.shiftKey){
 if(pts.size>1){const other=[...pts.values()].find(p=>p.pointerId!==e.pointerId),dist=p=>Math.max(1,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));zoom(dist(prev)/dist(e));dx/=2;dy/=2}
 const unit=v.width/innerWidth,c=Math.cos(v.a),s=Math.sin(v.a);dy/=Math.sin(v.p);
 target.x=clamp(target.x-unit*(dx*c+dy*s),extent.left,extent.right);target.z=clamp(target.z-unit*(dy*c-dx*s),extent.top,extent.bottom);
 }else{target.a-=dx*.006;target.p=clamp(target.p+dy*.005,.18,1.566)}
};
$('#photo').onclick=()=>{
 const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
 const ctx=out.getContext('2d');ctx.fillStyle=['#e6ebea','#efc4a4','#172440'][sky];ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(canvas,0,0);
 if(!coast){
  ctx.font='14px system-ui';ctx.fillStyle='#081727be';ctx.fillRect(0,out.height-25,248,25);
  ctx.fillStyle='#fff';ctx.fillText('© OpenStreetMap contributors · ODbL',6,out.height-7,235);
 }
 const a=document.createElement('a');a.download=east?'Fukuoka-Hakata-East-Airport.png':downtown?'Fukuoka-Hakata-Tenjin.png':'Fukuoka-Momochi.png';a.href=out.toDataURL();a.click()
};
const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let pending=false;
function wake(){
 if(!pending&&!document.hidden){pending=true;requestAnimationFrame(frame)}
}
for(const event of ['click','wheel','resize','visibilitychange','pageshow'])window.addEventListener(event,wake,true);
canvas.addEventListener('pointermove',()=>{if(pts.size)wake()});
function frame(now){
 pending=false;
 if(document.hidden)return;
 const dt=Math.min((now-stamp)/1000,.1);
 if(stamp&&dt<(lightMode ? .04 : .022)){wake();return}
 stamp=now;
 const elapsed=running?dt*speed:0;
 experience.update(elapsed);
 const street=experience.walking?experience.streetView(dt):null;
 const eye=street?street.position:v;
 const range=street?440:Math.max(100,v.width*Math.max(1,innerHeight/innerWidth));
 transit.step(elapsed,experience.hour,!lightMode&&(street||v.width<630),{x:eye.x,z:eye.z,range});
 if(stationBoard)stationBoard(experience.hour,transit.targets.train.waiting||transit.targets.local.waiting);
 if(running&&walk){clock+=dt;target.a+=dt*.065;if(clock>8)focus(active%(stops.length-2)+1)}
 if(!street&&experience.mode)experience.follow(target);
 if(reduceMotion?.matches&&!walk)Object.assign(v,target);
 let moving=false;
 for(const k in v){
  const diff=target[k]-v[k];
  if(Math.abs(diff)<(k==='a'||k==='p' ? .0001 : .02))v[k]=target[k];
  else{moving=true;v[k]+=diff*(1-Math.exp(-dt*5))}
 }
 details(street?90:v.width);
 lighting(experience.hour);
 if(coast&&sky===2)materials['windows-tri'].emissive.setHSL((transit.clock*.05)%1,.8,.26);
 tide.time.value=transit.clock;
 tide.night.value=sky===2?1:sky===1?.55:0;
 tide.rain.value=experience.rain?1:0;
 tide.zoom.value=street?0:clamp((v.width/innerWidth-.4)/2,0,1);
 shadow.visible=!lightMode;
 const {x,y,z,a,p,width}=v,h=width*innerHeight/innerWidth;
 // Clip buildings on the opposite sidewalk only while viewing a storefront.
 if(shopFocus&&(experience.mode||Math.hypot(target.x-shopFocus.x,target.z-shopFocus.z)>12||target.width>54))shopFocus=null;
 const atShop=shopFocus&&width<56&&Math.hypot(x-shopFocus.x,z-shopFocus.z)<12;
 camera.near=atShop?7600-13:1;
 camera.left=-width/2;camera.right=width/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();
 camera.position.set(x+7600*Math.sin(a)*Math.cos(p),y+7600*Math.sin(p),z+7600*Math.cos(a)*Math.cos(p));camera.lookAt(x,y,z);
 const viewer=street||camera;
 viewer.updateMatrixWorld();
 pedestrians(viewer);
 experience.weatherFrame(transit.clock,lightMode);
 rainStreets.frame({rain:experience.rain,dt:elapsed,time:transit.clock,sky,light:lightMode,view:eye,range,vehicles:transit.spray,isOpen,hour:experience.hour});
 canvas.dataset.wet=rainStreets.wetness.toFixed(2);
 meshes['trees-leaf'].visible=!winter&&(previousLevel===0||renderer.shadowMap.needsUpdate);
 $('#north i').style.transform='rotate('+a+'rad)';
 const scale=[500,200,100,50,20,10,5,2,1].find(m=>m*innerWidth/width<100)||1;
 $('#scale').textContent=scale+' m';$('#scale').style.width=scale*innerWidth/width+'px';
 renderer.render(scene,viewer);
 canvas.dataset.season=String(season);
 if(!canvas.dataset.overview)canvas.dataset.overview=JSON.stringify(renderer.info.render);
 canvas.dataset.idle=String(!running&&!moving&&!experience.moving);
 if(running||moving||experience.moving)wake();
}
frame(performance.now());
})();