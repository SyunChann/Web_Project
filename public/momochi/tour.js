(()=>{
'use strict';
const T=window.THREE,$=s=>document.querySelector(s),canvas=$('canvas'),tip=$('#tip');
if(!T){tip.textContent='화면을 불러오지 못했습니다. 새로고침해 주세요.';return}
let renderer;
try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})}catch{tip.textContent='3D 화면을 보려면 브라우저에서 WebGL을 켜 주세요.';return}
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,10000);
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
const batches={},obj=new T.Object3D(),color=new T.Color();
let seed=82473;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rand()*a.length)];
function part(x,y,z,w,h,d,c,rot=0,shape='box',group='city'){
 if(group==='city'&&shape==='box'&&h<=12){
  if(['#b0bf89','#91b365','#7d9946'].includes(c))group='grass';
  if(['#d9d5c7','#dfc6ac','#dad6ca','#c7c5b7','#d8c7a9','#cdc8b8','#d7be9a'].includes(c))group='paving';
  if(['#429ead','#398495','#4aa8ab','#539ba7'].includes(c))group='water';
  if(c==='#efd5a1')group='sand';
 }
 const key=group+'-'+shape;
 (batches[key]??=[]).push([x,y+h/2,z,w,h,d,c,rot]);
}
const trim=(x,y,z,w,h,d,c)=>part(x,y,z,w,h,d,c,0,'box','trim');
const rect=(x,z,w,d,c,y=1,h=1,r=0)=>part(x,y,z,w,h,d,c,r);
const circle=(x,y,z,w,h,d,c)=>part(x,y,z,w,h,d,c,0,'round');
const white='#faf2df',glass='#427788',metal='#cdd6d0',sand='#efd5a1';
part(0,-91,0,2200,30,1660,'#293f46');part(0,-61,0,2200,9,1660,'#a18768');part(0,-52,0,2200,43,1660,'#c49b74');
part(0,-9,0,2200,9,1660,'#429ead');
const downtown=document.body.dataset.area==='city';
const streets=downtown?[-672,-447,-321,-64,227,610,757]:[-321,105,299,545,761];
const roadCenters=downtown?[-1020,-815,-616,334,522,697,1059]:[-1000,-800,-645,-302,-110,72,290,718,952];
function roadClear(x,z,pad){
 return streets.every(b=>Math.abs(b-z)>(b===105?18:downtown?13:11)+pad)
  && (z< -335&&!downtown||roadCenters.every(a=>Math.abs(a-x)>11+pad));
}
const leaves=['#538346','#77983e','#3f7448','#86a74c','#376846','#668d44'];
function tree(x,z,h=9+rand()*10,y=2){
 const c=rand()<.17?'#f6bbcc':pick(leaves);
 if(y<5&&(!roadClear(x,z,h*.48)||(!downtown&&(x>-61&&x<10||z< -308&&(x< -965||x> -135&&x<20||x>619)))||(downtown&&(Math.abs(x-naka(z))<52||Math.abs(x-hakata(z))<20)))){for(let i=0;i<12;i++)rand();return}
 part(x,y,z,1,h*.57,1,'#71563d');
 for(let k=0;k<3;k++)part(x+(rand()-.5)*h*.38,y+h*(.22+rand()*.24),z+(rand()-.5)*h*.37,h*.66,h*.71,h*.67,c,rand()*5,'leaf','trees');
}
function grove(x,z,w,d,n){for(let i=0;i<n;i++)tree(x+(rand()-.5)*w,z+(rand()-.5)*d)}
function road(x,z,length,v,width=22){
 const strip=(offset,span,c,y)=>rect(x+(v?offset:0),z+(v?0:offset),v?span:length,v?length:span,c,y,.25);
 strip(0,width+9,'#dcd5c7',3.1);strip(0,width,'#677279',3.4);strip(0,.8,'#e3c891',3.7);
 for(let i=-length/2+8;i<length/2;i+=16)for(const side of [-1,1]){
 const a=side*width*.24;rect(x+(v?a:i),z+(v?i:a),v?.55:6,v?6:.55,'#e8e7d9',3.75,.15)}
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
}

// Central Fukuoka: approximate local metres east/south of 33.590 N, 130.408 E.
const naka=z=>-245+.48*z+30*Math.sin(z/145);
const hakata=z=>z>365?naka(z)+30:30+.09*z;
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
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:tint}));
 mesh.receiveShadow=true;scene.add(mesh);
}
function riverfront(){
 for(const [center,w] of [[naka,51],[hakata,19]]){
  ribbon(center,-830,830,-w-9,w+9,2.29,'#a39b89');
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
  part(x,2.77,z,.19,1.35,.19,'#394c4e');
  for(const y of [3.25,4.04])part(x+dx/2,y,z+1.5,.15,.12,Math.hypot(dx,3)+.05,'#405458',Math.atan2(dx,3));
 }
 for(let z=-29;z<208;z+=15){
  const x=naka(z);
  streetLamp(x+50.6,z,2.78);
  glow(x+49.65,4.16,z,.47,.32,.47,'#ffdb95');
  tree(x+76,z,7,2.62);
  if(z>140)bench(x+62,z,2.62);
 }
}
// Hakata west exit. The station mall shares the concourse, KITTE stands across the south plaza.
function terminal(){
 const west=-Math.PI/2;
 function stop(x,z,bus){
  const shade=bus?'#256b76':'#285242';
  rect(x,z,37,80,'#646f73',3,.28);
  rect(x,z,22,58,'#d3ccbb',3.29,.36);
  for(const side of [-1,1]){
   for(let i=-3;i<=3;i++)rect(x+side*16,z+i*9,.26,5,white,3.31,.05);
   for(let i=-2;i<=2;i++)part(x+side*4,3.65,z+i*11,.45,4.4,.45,metal);
  }
  rect(x,z,12,53,shade,8,.55);
  for(const side of [-1,1])glow(x+side*6,8,z,.32,.42,53,'#fdefc5');
  for(let i=-4;i<=4;i++)rect(x,z+i*5,11,4.55,'#a7c9ca',8.56,.13);
  for(let i=-2;i<=2;i++){
   bench(x,z+i*10,3.65);
   glow(x+3,7.72,z+i*10,1,.22,7,'#fff2cc');
  }
  part(x-5,6,z,1,3,16,shade);
  shopSign(x-5.6,7.5,z,bus?'BUS':'TAXI',shade,west,12);
  for(let i=0;i<(bus?2:6);i++){
   const a=x+13.9,b=z-21+i*(bus?26:8.1),len=bus?15:5.7;
   const paint=bus?'#ecede3':['#22353c','#f1c04c','#e8eeee'][i%3];
   part(a,3.7,b,3.2,bus?3.5:1.55,len,paint);
   part(a,bus?5.4:5.2,b,bus?3.35:2.86,bus?1.48:.98,bus?14.6:3.55,'#244858');
   rect(a,b,bus?3.45:2.9,bus?15:3.6,paint,bus?7:6.12,.27);
   if(bus){
    part(a,4.6,b,3.35,.7,len,'#be4e3d');
    for(let j=-3;j<=3;j++)fine(a,5.4,b+j*2,3.44,1.55,.14,white);
    fine(a,7.3,b,2,.58,5,metal);
   }else glow(a,6.41,b,1.25,.49,.58,'#ffe27b');
   for(const side of [-1,1])for(const end of [-1,1])part(a+side*1.58,3.34,b+len*.32*end,.32,1.17,1.17,'#24323b');
  }
  for(const side of [-1,1]){
   rect(718,z+side*35,23,10,'#646f73',3.32,.34);
   for(let j=-3;j<=3;j++)rect(x+13.9,z+side*30+j*.88,5,.49,white,3.4,.09);
  }
  trail([[x+8,z-25],[x+8,z+25]],3.7,0,9);
 }
 stop(739,292,true);stop(739,466,false);
 // South wing of JR Hakata City
 part(848,3,503,98,61,88,'#ded1bb');
 for(let y=7;y<62;y+=6)part(848,y,503,99,3.9,89,glass,0,'box','windows');
 for(let z=461;z<548;z+=5)part(798,3,z,1.6,61,.65,'#ebdac1');
 rect(848,503,101,91,white,64,1);
 part(796,41,503,3,16,64,'#614738');
 shopSign(794,49,503,'HAKATA HANKYU','#614738',west,51);
 rect(786,503,24,74,'#b69a71',10,1);
 // KITTE Hakata / Marui
 part(751,3,551,64,50,75,'#e8e1d4');
 for(let y=6;y<50;y+=5)part(751,y,551,65,3.6,76,'#4e7280',0,'box','windows');
 for(let z=515;z<588;z+=4)part(718,3,z,.95,50,.7,white);
 for(let x=721;x<783;x+=4)part(x,3,512,.8,50,1.6,white);
 rect(751,551,67,78,white,53,1.3);
 rect(751,551,59,70,'#859391',54.3,.4);
 for(let j=0;j<5;j++)fine(734+j*8,54.7,560,6,2,8,metal);
 part(717,31,549,2,14,46,'#743c33');shopSign(715.7,38,549,'KITTE','#743c33',west,39);
 part(751,30,511,40,12,1,'#a44939');shopSign(751,36,510,'OIOI','#a44939',Math.PI,34);
 rect(749,509,60,7,metal,9,1);
 trail([[768,258],[768,381],[768,443],[768,499],[790,499],[790,576]],3.25,5,44);
 trail([[724,357],[748,363],[785,363]],3.26,5,18);
 for(let z=267;z<572;z+=14)if(z<380||z>438)tree(777,z,8,3);
}
function buildDowntown(){
 rect(0,0,2200,1660,'#c7c5b7',-9,11);
 // Two riverbanks with a tapering entertainment district between them.
 riverfront();
 for(let z=-825;z<830;z+=10){
  for(const [x,w] of [[naka(z),102],[hakata(z),38]]){
   rect(x+(rand()-.5)*(w-12),z,rand()*8+1,1,'#73bbc2',2.52,.1);
  }
 }
 const avenues=[-1020,-815,-616,334,522,697,1059];
 for(const x of avenues)road(x,0,1660,true);
 for(const z of streets)road(0,z,2200,false,26);
 for(const x of avenues)for(const z of streets)for(let i=-4;i<=4;i++)rect(x+i*2,z+17,1,5,white,4,.1);
 for(let x=-1067;x<1080;x+=49)for(let z=-794;z<806;z+=49){
  if(!roadClear(x,z,21))continue;
  if(Math.abs(x-naka(z))<89||Math.abs(x-hakata(z))<48)continue;
  if(x>712&&z>125||x>65&&x<310&&z>-265&&z<240||x< -330&&x> -810&&z>-370&&z<44)continue;
  if(x>877)continue;
  if(rand()<.08){grove(x,z,29,26,10);continue}
  const h=12+Math.floor(rand()**2*(x< -600?14:7))*5;
  const width=30+rand()*9,wSign=width/2+.62;
  block(x,z,width,29+rand()*10,h);
  if(x>naka(z)&&x<hakata(z)){
   for(let j=0;j<3;j++)part(x-wSign,6+j*7,z,.45,4,7,pick(['#db4942','#f1c15b','#318bad','#fff2cb']),0,'box','signs');
  }
 }
 for(let z=-800;z<805;z+=15){
  const x=naka(z);
  if(streets.every(b=>Math.abs(b-z)>18)){
   tree(x-60,z,10);if(z<325&&(z< -48||z>209))tree(x+60,z,8);
   if(z>=-35&&z<=130){
    rect(x+68,z,12,8,'#b73f29',6,1);
    fine(x+72,2,z,1,4,7,'#ca9654');
    for(const end of [-3,3])fine(x+64,2,z+end,.28,4,.28,'#7a4630');
    for(let i=-1;i<=1;i++)part(x+62,5,z+i*2,1,2,1,'#ffaf45',0,'box','signs');
   }
  }
 }
 // Hakata station, platforms, concourse, forecourt and clock.
 rect(960,0,120,1660,'#858b8e',10,2);
 for(let z=-800;z<820;z+=38){
  if(streets.some(b=>Math.abs(b-z)<20))continue;
  for(const x of [905,960,1015])part(x,2,z,3.5,8,4.5,'#a59f94');
  part(960,9,z,120,1,5,metal);
 }
 for(let x=913;x<=1010;x+=16){
  for(const d of [-2,2])rect(x+d,0,1,1660,metal,12,.4);
  rect(x+6,413,5,450,white,12,3);
  rect(x+6,413,7,427,'#91a6ab',19,2);
 }
 rect(815,414,196,330,'#dad6ca',2,1);
 part(853,3,415,98,54,255,'#eae6dc');
 for(let y=9;y<56;y+=5)part(803,y,415,3,3,245,glass,0,'box','windows');
 for(let z=295;z<541;z+=8)part(801,3,z,3,54,1.2,white);
 rect(851,415,103,260,metal,57,3);grove(849,374,71,158,72);
 part(797,3,408,11,55,45,glass);rect(771,408,63,50,metal,15,2);
 const clockFace=new T.Mesh(new T.CircleGeometry(12,40),new T.MeshBasicMaterial({color:0xfff5d5}));
 clockFace.position.set(791,40,408);clockFace.rotation.y=-Math.PI/2;scene.add(clockFace);
 part(790,40,408,.8,8,.7,'#32464f');part(790,40,411,.8,.7,7,'#32464f');
 for(let i=0;i<12;i++){let t=i*Math.PI/6;part(790,39.5+10*Math.sin(t),408+10*Math.cos(t),1,1,1,glass)}
 
 // Curved terracotta galleries around the canal and fountain.
 rect(189,79,211,254,'#dfc6ac',2,1);
 rect(178,73,37,220,'#4aa8ab',3,.4);
 circle(178,3,76,82,1,82,'#5caebd');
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
// Kushida shrine courtyard.
 grove(190,-179,188,87,155);
 for(let i=0;i<3;i++){
  const x=132+i*49;part(x,2,-153,39,12,30,'#a04429');
  part(x,14,-153,62,14,53,'#354a49',0,'cone');
 }
 for(const x of [166,188])part(x,2,-104,3,20,3,'#b84328');
 for(const y of [17,22])part(177,y,-104,35,2,4,'#a52c22');
 // ACROS stepped gardens and Tenjin Central Park.
 rect(-477,-146,244,250,'#91b365',2,.7);
 for(let i=0;i<14;i++){
  const z=-238+i*8,h=61-i*4;
  part(-477,2,z,148,h,9,glass);
  part(-477,h-2,z,148.5,3,9.5,'#456578',0,'box','windows');
  rect(-477,z,151,9,'#7d9946',h+2,1);
  for(let k=0;k<17;k++)tree(-545+k*8,z,5+rand()*3,h+3);
 }
 grove(-563,-80,34,95,64);grove(-392,-87,26,77,48);
 rect(-478,-105,12,42,white,3,.3);
 for(const x of [-758,-681])for(const z of [-266,-161]){
  block(x,z,58,60,50+rand()*44);
 }
}

if(downtown)buildDowntown();
else {
for(let i=0;i<1500;i++){
 let x=rand()*2170-1085,z=rand()*620-819;
 rect(x,z,rand()*22+2,.8,pick(['#8ccfca','#73babb','#a7dada']),.1,.1);
}
function land(x,z,w,d){part(x,-6,z,w,8,d,'#b0bf89')}
land(-716,260,768,1140);land(-191,260,278,1140);land(551,168,1098,1324);
land(-551,-333,838,85);land(319,-410,600,61);
for(const [x,z,w] of [[-545,-376,850],[320,-442,605]]){
 rect(x,z,w,79,sand,.4,2);rect(x,z-41,w,6,'#d3f1d8',.2,.3);
 rect(x,z+34,w,8,white,2.6,.6);
 for(let i=0;i<65;i++){let a=x+(rand()-.5)*(w-15);circle(a,2.5,z+rand()*21,4,2,4,pick([white,'#dc7661','#60b5bf']))}
 for(const end of [-1,1])rect(x+end*(w/2-6),z-54,14,126,'#8c9994',0,4);
}
rect(-27,259,55,1140,'#539ba7',.25,.35);
for(const x of [-59,6])rect(x,250,9,1150,metal,2,1);
const avenues=[-1000,-800,-645,-302,-110,72,290,718,952];
for(const x of avenues)road(x,248,1162,true);
for(const z of streets)road(0,z,2200,false,z===105?36:23);
for(const x of avenues)for(const z of streets)for(let i=-4;i<=4;i++)rect(x+i*2,z+23,1.2,5,white,4,.1);
for(let i=0;i<avenues.length-1;i++)for(let j=0;j<streets.length-1;j++){
 const l=avenues[i]+22,r=avenues[i+1]-22,u=streets[j]+25,b=streets[j+1]-24;
 if(l<0&&r>0)continue;
 if(i===2&&j<=2||i===6&&j===0||i===5&&j===0||i===3&&j===0){if(i!==6)grove((l+r)/2,b-12,r-l,18,45);continue}
 const nx=Math.floor((r-l)/43),nz=Math.floor((b-u)/46);
 for(let a=0;a<nx;a++)for(let k=0;k<nz;k++){
 const x=l+(a+.5)*(r-l)/nx,z=u+(k+.5)*(b-u)/nz;
  if(!roadClear(x,z,21))continue;
 if(rand()<.13){grove(x,z,28,27,12);continue}
 block(x,z,24+rand()*15,26+rand()*13,10+Math.floor(rand()**2*10)*5);
 }
}
for(const z of streets)for(let x=-1080;x<1080;x+=13)if(Math.abs(x+27)>38&&avenues.every(a=>Math.abs(a-x)>18))tree(x,z-25,10+rand()*3);
for(const x of [-1070,-1043,-83,33,1010,1065])grove(x,225,25,1100,160);
grove(-900,-65,91,302,210);grove(-206,-99,105,250,215);
for(let i=0;i<72;i++)if(roadClear(-1080+i*30,805,13))block(-1080+i*30,805,23,32,11+rand()*20);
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
for(let i=0;i<2;i++){let x=-475+(i?1:-1)*88;grove(x,-99,70,248,164);grove(x,211,85,124,110)}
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
grove(-476,494,264,28,107);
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
grove(177,-45,125,95,154);grove(837,-344,364,46,141);
for(let i=0;i<70;i++)tree(-787+i*10,-296,10);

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
}
for(const z of streets)for(let x=-1060;x<1080;x+=46){
 const side=z===105?20:14;
 if(roadCenters.some(a=>Math.abs(a-x)<22))continue;
 streetLamp(x,z+side,3.4);
 if((x+1060)%92===0)bench(x+6,z+side,3.4);
}
const intersections=downtown?[-1020,-815,-616,334,522,697,1059]:[-1000,-800,-645,-302,-110,72,290,718,952];
for(const x of intersections)for(const z of streets){
 const edge=z===105?21:15;
 for(const side of [-1,1]){
  const a=x+14*side,b=z+edge*side;
  fine(a,3.3,b,.35,6,.35,'#34404a');fine(a-3*side,9,b,6,.32,.32,metal);
  fine(a-5*side,8,b,3.2,1,.5,'#24343d');
  for(let i=-1;i<=1;i++)glow(a-5*side+i,8.22,b,.55,.55,.65,i===1?'#51e4ad':'#522e2c');
 }
}
const labels=[];
function shopSign(x,y,z,word,tint,angle=0,width=9){
 const board=document.createElement('canvas');board.width=256;board.height=80;
 const ctx=board.getContext('2d');ctx.fillStyle=tint;ctx.fillRect(0,0,256,80);
 ctx.strokeStyle='#fff2cc';ctx.strokeRect(4,4,248,72);ctx.fillStyle='#fff8e3';ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.fillText(word,128,57,238);
 const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;
 const mesh=new T.Mesh(new T.PlaneGeometry(width,width*.3125),new T.MeshBasicMaterial({map,side:T.DoubleSide}));
 mesh.position.set(x,y,z);mesh.rotation.y=angle;labels.push(mesh);scene.add(mesh);
}
const paths=[],seats=[],glassPanels=[];
const shopTypes=[
 ['LAWSON','#1671bc',[white,'#1671bc',white]],
 ['7-ELEVEN','#147652',['#ee8228','#168553','#ce3725']],
 ['FamilyMart','#1974ac',['#14aa6a',white,'#1687cc']]
];
function convenience(x,index){
 const [name,brand,bands]=shopTypes[index];
 // Open-front shell with a recessed entrance, glazed shop windows and lit shelves.
 rect(x,-15,18,13,white,2,.28);
 part(x,2,-21,18,6,.4,'#d7d6ce');
 rect(x,-15,19,14,white,8,.6);
 for(const sign of [-1,1]){
  part(x+sign*8.8,2,-15,.4,6,12,metal);
  fine(x+sign*1.6,2,-9,.18,4.4,.2,metal);
  fine(x+sign*5.2,2,-9,7.2,.4,.25,brand);
  for(let i=0;i<3;i++){
   const a=x+sign*5.2;
   fine(a,2.5+i*.77,-10.6,6.2,.12,1,white);
   for(let j=0;j<10;j++)fine(a-2.7+j*.6,2.6+i*.77,-10.5,.43,.4+j%3*.08,.54,[brand,'#d59735','#be4230',white,'#73a450'][(i+j)%5]);
  }
  glow(x+sign*4.6,6,-12,7,.12,.4,'#fff3cc');
  const pane=new T.Mesh(new T.PlaneGeometry(7,3.5),new T.MeshBasicMaterial({color:0x93dcee,transparent:true,opacity:.24,depthWrite:false}));
  pane.position.set(x+sign*5.2,4.2,-8.95);glassPanels.push(pane);scene.add(pane);
  for(let k=1;k<4;k++)fine(x+sign*(1.6+k*1.8),2.4,-8.9,.095,3.7,.12,metal);
 }
 fine(x,6,-8.6,18.5,2,.6,white);
 bands.forEach((c,i)=>fine(x,7.65-i*.62,-8.21,18.5,.61,.16,c));
 shopSign(x,7.28,-8,name,brand,0,8);
 fine(x-8,2,-6,.24,8,.24,metal);
 shopSign(x-8,10,-6,name,brand,0,5);
 vending(x+8,-6,2);
}
function trail(points,y,width,count,tint='#d7be9a',bike=false){
 const spans=[];let length=0;
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z;
  const size=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);
  if(width)rect((x+u)/2,(z+v)/2,width,size+.32,tint,y-.17,.17,angle);
  spans.push({x,z,dx,dz,size,angle,start:length});length+=size;
 }
 paths.push({spans,length,y,count,bike});
}
function promenade(x,z,y,n){
 for(let i=-3;i<=3;i++){
  bench(x+i*11,z,y);streetLamp(x+i*11-4,z,y);
  if(i%2===0)seats.push([x+i*11,z+.24,y+.58,0]);
 }
 vending(x+37,z,y);trail([[x-37,z+4],[x+37,z+4]],y+.06,5,n);
}
const crossX=downtown?697:-645,crossZ=downtown?368:15;
const signals=[];
for(let j=-6;j<=6;j++)rect(crossX+j*1.73,crossZ,1,6,white,3.9,.12);
for(const side of [-1,1]){
 const x=crossX+side*13;
 fine(x,3.3,crossZ+4,.3,4,.3,'#293742');
 fine(x,6,crossZ+4,1.4,2,.5,'#172b35');
 for(const i of [0,1]){
  const lamp=new T.Mesh(shapes.box,new T.MeshBasicMaterial());
  lamp.position.set(x,6.55+i*.9,crossZ+4);lamp.scale.set(.73,.68,.65);
  signals.push(lamp);scene.add(lamp);
 }
}
if(downtown){
 terminal();promenade(-482,-39,2.7,24);promenade(179,-124,2,16);
 shopSign(790,22,408,'博多駅','#254659',-Math.PI/2,32);
 shopSign(176,17,-132,'櫛田神社','#904939',0,17);
 shopSign(201,31,181,'CANAL CITY','#913735',0,32);
 for(let i=0;i<12;i++){
  const z=-35+i*15,x=naka(z)+68;
  fine(x-5.2,2.4,z,1,1.3,7,'#b78959');
  for(let j=-2;j<=2;j++){
   fine(x-6.4,2.63,z+j*1.35,.6,.85,.6,'#a34832');
   glow(x-6,5.1,z+j*1.35,.62,1,.6,'#ff7141');
  }
  shopSign(x-6.3,7.2,z,['博多','焼鳥','屋台','おでん','ラーメン','餃子'][i%6],['#ba302d','#184b57','#c06821'][i%3],-Math.PI/2,9);
  for(let k=0;k<3;k++)part(x-20-k*4,2.55,z,1.9,.1,4-k,'#e8a956',0,'box','reflection');
 }
 for(let i=0;i<3;i++)convenience(-758+i*47,i);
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
  seats.push([x-6.4,z,3.48,Math.PI/2],[x-6.4,z+1.35,3.48,Math.PI/2]);
  fine(x-4,3.2,z,2,.25,6,metal);
  for(let i=-1;i<=1;i++)fine(x-4,3.5,z+i*1.4,1,.32,1,'#384345');
 }
 const ring=Array.from({length:33},(_,i)=>[178+45*Math.sin(i*Math.PI/16),76+45*Math.cos(i*Math.PI/16)]);
 trail(ring,3.7,5,34,'#eacdb0');
}else{
 promenade(-475,-131,3.3,28);promenade(-480,-492,6,9);promenade(-473,335,3,23);
 trail([[-494,-122],[-494,-52],[-479,-33],[-451,-33],[-451,-113]],3.5,5,38);
 trail([[-924,-353],[-735,-353],[-568,-353],[-423,-353],[-180,-353]],3.4,9,82,'#ba9165');
 trail([[-920,-343],[-185,-343]],3.45,4,12,'#96a59c',true);
 for(let i=0;i<120;i++)fine(-923+i*6,3.41,-353,.1,.03,9,'#876b50');
 for(let j=0;j<2;j++)for(let i=0;i<20;i++){
  const x=-505+j*60,z=-248+i*5.6;
  part(x,3,z,.42,4,.42,'#604231');
  part(x,6,z,6,5,6,'#ffc4d5',0,'leaf','trees');
 }
 trail([[-475,-251],[-475,-145]],3.55,8,20);
 shopSign(-475,10,49.5,'FUKUOKA TOWER','#23546e',0,24);
 shopSign(-473,21,403,'福岡市博物館','#69574c',Math.PI,25);
 for(let i=0;i<32;i++){
  const x=-918+i*24,z=-380+Math.sin(i)*7;
  fine(x,2.4,z,.18,3,.18,white);part(x,5.4,z,6,1.8,6,i%2?'#e25f45':white,0,'cone','fine');
  if(i%2===0)seats.push([x+2,z,2.75,0]);
  fine(x+2,2.5,z,1,.25,3,'#58acae');
 }
 for(let i=0;i<72;i++){
  const a=i*Math.PI/36;
  fine(519+165*Math.sin(a),6,-137+165*Math.cos(a),1,15,1,metal);
  glow(519+165*Math.sin(a),21,-137+165*Math.cos(a),2,1,2,'#ffdf98');
 }
 trail([[457,39],[580,39]],6.1,4,27);
}
const walkers=[];
for(const path of paths)for(let i=0;i<path.count;i++)walkers.push({path,offset:(i+.5)*path.length/path.count,speed:(i%2?-1:1)*(path.bike?4.8:1.05+i%5*.15)});
const crossers=10;
const crowd=new T.InstancedMesh(shapes.box,new T.MeshLambertMaterial(),(walkers.length+seats.length+crossers)*9);
crowd.frustumCulled=false;scene.add(crowd);
const wheels=new T.InstancedMesh(new T.TorusGeometry(.37,.055,5,16),new T.MeshLambertMaterial({color:0x293842}),24);
wheels.frustumCulled=false;scene.add(wheels);
const clothes=['#284858','#be5341','#eab047','#f3ecd9','#466973','#647bbb','#d887a1'];
for(let i=0;i<crowd.count/9;i++){
 const shirt=clothes[i%7],pants=i%3?'#304055':'#a58469';
 ['#e7b896',shirt,pants,pants,shirt,shirt,i%4?'#392f2b':white,'#854428','#277890'].forEach((c,k)=>crowd.setColorAt(i*9+k,color.set(c)));
}
const fountain=new T.InstancedMesh(shapes.box,new T.MeshBasicMaterial({color:0xbffbff}),24);
fountain.frustumCulled=false;scene.add(fountain);
let walked=0;
function pedestrians(dt){
 walked+=dt;
 fountain.visible=downtown&&crowd.visible;
 if(fountain.visible){
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,h=6+4*Math.cos(a*3+walked*2);
   obj.position.set(178+19*Math.sin(a),4+h/2,76+19*Math.cos(a));obj.rotation.set(0,0,0);
   obj.scale.set(.5,h,.5);obj.updateMatrix();fountain.setMatrixAt(i,obj.matrix);
  }
  fountain.instanceMatrix.needsUpdate=true;
 }
 wheels.visible=crowd.visible&&!downtown;
 for(const lamp of signals)lamp.visible=crowd.visible;
 if(!crowd.visible)return;
 let index=0,wheel=0;
 function person(x,z,y,a,stride,sitting=false,bike=false){
  const sin=Math.sin(a),cos=Math.cos(a);
  function piece(k,side,height,forward,w,h,d,tilt=0){
   if(!w){
    obj.position.set(0,-200,0);obj.scale.setScalar(.001);obj.updateMatrix();crowd.setMatrixAt(index*9+k,obj.matrix);return;
   }
   obj.position.set(x+cos*side+sin*forward,y+height,z-sin*side+cos*forward);
   obj.scale.set(w,h,d);obj.rotation.set(tilt,a,0,'YXZ');obj.updateMatrix();crowd.setMatrixAt(index*9+k,obj.matrix);
  }
  const base=sitting ? .35:0;
  piece(0,0,1.64-base,0,.35,.36,.35);piece(6,0,1.82-base,0,.38,.13,.39);
  piece(1,0,1.12-base,0,.46,.73,.34);
  for(const j of [-1,1]){
   piece(j<0?2:3,j*.13,sitting ? .29:.4,sitting ? .26:0,.19,.8,.21,sitting?-1.15:j*stride);
   piece(j<0?4:5,j*.31,1.1-base,bike ? .21:0,.15,.64,.17,bike?-.95:-j*stride);
  }
  piece(7,0,1.12-base,-.21,index%3 ? .32:0,.44,.14);
  piece(8,0,.55,0,bike ? .12:0,.18,1.4);
  if(bike)for(const j of [-1,1]){
   obj.position.set(x+j*.62*sin,y+.38,z+j*.62*cos);obj.rotation.set(0,a+Math.PI/2,0);obj.scale.setScalar(1);obj.updateMatrix();wheels.setMatrixAt(wheel++,obj.matrix);
  }
  index++;
 }
 for(const {path,offset,speed:s} of walkers){
  const phase=((offset+walked*s)%(path.length*2)+path.length*2)%(path.length*2);
  const distance=path.length-Math.abs(path.length-phase);
  const span=path.spans.find(p=>p.start+p.size>=distance)||path.spans.at(-1);
  const t=(distance-span.start)/span.size,dir=(phase>path.length?-1:1)*Math.sign(s);
  const lane=dir*(.53+index%3*.29);
  person(span.x+t*span.dx+Math.cos(span.angle)*lane,span.z+t*span.dz-Math.sin(span.angle)*lane,path.y,span.angle+(dir<0?Math.PI:0),Math.sin(walked*6+index)*.43,false,path.bike);
 }
 for(const [x,z,y,a] of seats)person(x,z,y-.43,a,0,true);
 const phase=walked%32,green=phase<21;
 signals.forEach((lamp,i)=>lamp.material.color.set(i%2?(green?'#362a2a':'#ff4333'):(green?'#35ff9d':'#163433')));
 for(let i=0;i<crossers;i++){
  const t=clamp((phase-i*.24)/17,0,1),dir=(i%2?1:-1)*(Math.floor(walked/32)%2?-1:1);
  person(crossX+dir*(t-.5)*27,crossZ+(i-4.5)*.52,3.99,dir*Math.PI/2,t>0&&t<1 ? .42*Math.sin(walked*7+i):0);
 }
 crowd.instanceMatrix.needsUpdate=true;wheels.instanceMatrix.needsUpdate=true;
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
const surfaces={grass:ground('grass',11),paving:ground('paving',14),water:ground('water',23),sand:ground('sand',7)};
const canopy=pattern(ctx=>{
 for(let i=0;i<175;i++){
  const angle=noise()*Math.PI*2,r=Math.sqrt(noise())*101;
  const x=128+Math.cos(angle)*r,y=128+Math.sin(angle)*r;
  const shade=130+noise()*70+(128-y)*.32;
  for(let k=0;k<44;k++){
   const dx=noise()*32-16,dy=noise()*32-16;
   const value=Math.min(255,Math.round(shade+noise()*48-dy*2));
   ctx.fillStyle='rgb('+value+','+value+','+value+')';
   ctx.beginPath();ctx.ellipse(x+dx,y+dy,2+noise()*3,4+noise()*5,noise()*Math.PI,0,Math.PI*2);ctx.fill();
  }
 }
});
const branches=new T.MeshLambertMaterial({map:canopy,alphaTest:.42,side:T.DoubleSide});
const foliage=[];
const crowns=batches['trees-leaf'];
const sections=new Map();
crowns.forEach(([x,,z],i)=>{
 const key=Math.floor(x/310)+','+Math.floor(z/310);
 if(!sections.has(key))sections.set(key,[]);
 sections.get(key).push(i);
});
const plane=new T.PlaneGeometry(1,1);
for(const indices of sections.values()){
 const mesh=new T.InstancedMesh(plane,branches,indices.length*2);
 indices.forEach((id,j)=>{
  const [x,y,z,w,h,d,c,a]=crowns[id];
  for(let k=0;k<2;k++){
   obj.position.set(x,y,z);obj.scale.set(w*1.42,h*1.45,d);
   obj.rotation.set(k===1?-.74:.36,a+k*Math.PI/2,0,'YXZ');
   obj.updateMatrix();mesh.setMatrixAt(j*2+k,obj.matrix);mesh.setColorAt(j*2+k,color.set(c).multiplyScalar(1.45));
  }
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
const meshes={},levels=[],materials={};
for(const [key,items] of Object.entries(batches)){
 const [kind,shape]=key.split('-');
 const level=['fine','lights','reflection'].includes(kind)?2:kind==='trim'?1:0;
 const mat=materials[key]=surfaces[kind] || new T.MeshStandardMaterial({roughness:.83});
 if(kind==='windows'&&shape==='box')mat.map=windowMap;
 // Independent bounds let Three cull whole blocks on close approaches.
 const tiles=new Map();
 for(const row of items){
  const size=level===2?270:760;
  const id=(level||key==='city-box'||key==='windows-box')?
   Math.floor(row[0]/size)+','+Math.floor(row[2]/size):'all';
  if(!tiles.has(id))tiles.set(id,[]);
  tiles.get(id).push(row);
 }
 for(const rows of tiles.values()){
  const mesh=new T.InstancedMesh(shapes[shape],mat,rows.length);
  rows.forEach(([x,y,z,w,h,d,c,a],i)=>{
   obj.position.set(x,y,z);obj.rotation.y=a;obj.scale.set(w,h,d);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(c));
  });
  mesh.castShadow=!level&&kind!=='windows';mesh.receiveShadow=true;scene.add(mesh);meshes[key]=mesh;
  if(level)levels.push([mesh,level,kind]);
 }
}
let previousLevel=-1;
function details(width){
 const level=lightMode?0:width<610?2:width<1480?1:0;
 if(level===previousLevel)return;
 previousLevel=level;
 for(const [mesh,min,kind] of levels)mesh.visible=level>=min&&(kind!=='reflection'||sky===2);
 for(const {mesh} of foliage)mesh.visible=level>0;
 for(const pane of glassPanels)pane.visible=level===2;
 for(const label of labels)label.visible=level===2;
 crowd.visible=level===2;
 for(const vehicle of vehicleExtras)vehicle.visible=level===2;
 canvas.dataset.detail=String(level);
}
const shadow=new T.Mesh(new T.PlaneGeometry(5800,5800),new T.ShadowMaterial({opacity:.2}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=-92;shadow.receiveShadow=true;scene.add(shadow);
const vehicles=[],vehicleExtras=[],carParts=[];
const fleet=new T.InstancedMesh(shapes.box,new T.MeshLambertMaterial(),130);
fleet.frustumCulled=false;scene.add(fleet);
function updateCars(){
 carParts.forEach(([car,shape],i)=>{
  shape.position.x=car.position.x;shape.position.z=car.position.z;
  shape.updateMatrix();fleet.setMatrixAt(i,shape.matrix);
 });
 fleet.instanceMatrix.needsUpdate=true;
}
const extraGeometry=new T.BoxGeometry(),paints={};
function extra(parent,x,y,z,w,h,d,c){
 const paint=paints[c]??=new T.MeshLambertMaterial({color:c});
 const mesh=new T.Mesh(extraGeometry,paint);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
 parent.add(mesh);vehicleExtras.push(mesh);
}
for(let i=0;i<65;i++){
 const bus=i%8===0,vehicle=new T.Group(),s=i%2?1:-1,z=pick(streets);
 for(const [w,h,d,y,c] of [[bus?13:6,bus?3:1.7,3,5,pick([white,'#dc5e40',glass,'#f6d672',white])],[bus?11:3.5,1,6/2,6.3,'#354d58']]){
 const m=new T.Object3D();m.scale.set(w,h,d);m.position.y=y;fleet.setColorAt(carParts.length,color.set(c));carParts.push([vehicle,m])}
 for(const side of [-1,1]){
  extra(vehicle,side*(bus?6.55:3.05),5,0,.2,.4,2.4,side===s?'#fff3ae':'#ce482d');
  for(const end of [-1,1])extra(vehicle,side*(bus?4:2),4.3,end*1.5,1,1,.4,'#242c32');
 }
 if(bus)for(let j=-4;j<=4;j+=2)extra(vehicle,j,6.3,0,.2,1,3.2,white);
 vehicle.position.set(rand()*2160-1080,0,z+s*5);vehicles.push([vehicle,s*(9+rand()*12)]);scene.add(vehicle)
}
const waterTraffic=[];
for(let i=0;i<(downtown?4:8);i++){
 const boat=new T.Group();
 for(const [w,h,d,y,c] of [[44,4,12,2,'#25526c'],[34,6,10,7,white],[28,2,11,9,glass],[13,4,8,12,white],[64,.3,2,.6,'#9adad5']]){
 const m=new T.Mesh(shapes.box,new T.MeshLambertMaterial({color:c}));m.scale.set(w,h,d);m.position.set(w===64?-53:0,y,0);boat.add(m)}
 boat.position.set(rand()*1950-990,0,-630-i*25);scene.add(boat);
 if(downtown){boat.scale.setScalar(.45);boat.position.z=-700+i*400;waterTraffic.push(boat)}
 else vehicles.push([boat,8+i])
}
const train=new T.Group();
if(downtown){
 for(let i=0;i<6;i++)for(const [width,height,y,tint] of [[7,5,15,white],[7.2,1.5,16,glass],[7.3,.6,14,'#1b5eb3']]){
  const m=new T.Mesh(shapes.box,new T.MeshLambertMaterial({color:tint}));
  m.scale.set(width,height,27);m.position.set(977,y,i*28);train.add(m)
 }
 for(let i=0;i<6;i++){
  for(const side of [-1,1])extra(train,977,15,28*i+side*10,7.45,4,2.5,metal);
  for(let j=-7;j<=7;j+=2)extra(train,977,16,28*i+j,7.4,1.6,.24,white);
  extra(train,977,18,28*i,4,1,10,metal);
 }
 train.position.z=-530;scene.add(train)
}
function transit(dt){
 train.position.z+=dt*32;if(train.position.z>830)train.position.z=-1000;
 for(const boat of waterTraffic){
  let z=boat.position.z+dt*12;if(z>790)z=-790;
  boat.position.set(naka(z),2.55,z);boat.rotation.y=-Math.atan2(1,naka(z+1)-naka(z));
  boat.visible=streets.every(b=>Math.abs(b-z)>27)
 }
}
let sky=0,active=0,running=true,speed=1,walk=false,clock=0,stamp=0;
let target={},v={};
const stops=downtown?[
 ['전경',0,0,0,2810,-.44,.74],['하카타역',806,25,418,458,-1.31,.74],
 ['캐널시티',181,20,76,375,-1,.74],['구시다 신사',177,10,-153,235,-.2,.55],
 ['나카스',-238,14,16,420,.34,.74],['텐진',-511,22,-151,455,-.3,.57],
 ['위에서',0,0,0,2390,0,1.566]
]:[['전경',0,0,0,2700,-.46,.71],['타워',-475,106,18,356,-.65,.37],['모모치 해변',-485,15,-510,348,2.65,.58],['돔',519,28,-137,544,.64,.62],['박물관',-474,12,421,324,2.77,.5],['위에서',0,0,0,2390,0,1.566]];
function fit(){
 const ratio=innerWidth/innerHeight;
 return Math.max(1,(active===0? .84 : active===stops.length-1?.8: .85)*ratio)*(innerWidth<730&&active===0?1.05:1)
}
function resize(){resolution();renderer.setSize(innerWidth,innerHeight);if(active>=0)target.width=stops[active][4]*fit()}
function group(id,names,fn){
 names.forEach((name,i)=>{const b=document.createElement('button');b.innerHTML=name;b.onclick=()=>fn(i);$(id).append(b)})
}
function mark(id,n){[...$(id).children].forEach((b,i)=>{b.classList.toggle('on',n===i);b.setAttribute('aria-pressed',String(n===i))})}
function focus(i){
 active=i;mark('#places',i);const [,x,y,z,width,a,p]=stops[i];
 target={x,y,z,width:width*fit(),a,p};
 if(v.a!==undefined)target.a=v.a+Math.atan2(Math.sin(a-v.a),Math.cos(a-v.a));
 clock=0;tip.textContent=walk?stops[i][0]+'　·　'+(downtown?['','역 광장과 철도 승강장','운하를 감싸는 상업 지구','하카타의 신사와 도리이','나카강 포장마차 거리','아크로스 후쿠오카와 중앙공원']:['','높이 234m의 삼각형 전망 타워','바다 위의 마리존','개폐식 지붕의 야구장','후쿠오카시 박물관과 수공간'])[i]:'';
}
function stop(){walk=false;$('#guide').textContent='건축 산책　›';tip.textContent=''}
group('#places',stops.map(s=>s[0]),i=>{stop();focus(i)});
group('#season',['봄','여름','가을','겨울'].map(s=>'<b></b>'+s),i=>{
 mark('#season',i);
 const mesh=meshes['trees-leaf'];
 batches['trees-leaf'].forEach((row,j)=>{
 const c=row[6];color.set(i===0?c:i===1?leaves[j%6]:i===2?['#b64526','#eba136','#c06524','#8c873e','#c09324'][Math.floor(j/3)%5]:['#97a9a5','#c7d7d5','#60817a','#e8ece6'][Math.floor(j/3)%4]);
 mesh.setColorAt(j,color)
 });mesh.instanceColor.needsUpdate=true;
 for(const section of foliage){
  section.indices.forEach((id,j)=>{
   mesh.getColorAt(id,color);color.multiplyScalar(1.45);
   for(let k=0;k<2;k++)section.mesh.setColorAt(j*2+k,color);
  });
  section.mesh.instanceColor.needsUpdate=true;
 }
});
group('#sky',['☀ 낮','☼ 노을','☾ 밤'],i=>{
 sky=i;previousLevel=-1;mark('#sky',i);
 sun.position.set(...[[-900,1800,-700],[-1900,680,500],[550,1200,-1700]][i]);sun.color.set([0xfff3df,0xffad68,0x98c5ff][i]);sun.intensity=[2.05,2.5,.58][i];ambient.intensity=[1.65,1.1,.57][i];ambient.color.set([0xf2fbff,0xffcfa4,0x789cdf][i]);
 materials['lights-box'].emissive.set([0,0x77411a,0xffae4a][i]);
 if(downtown)materials['reflection-box'].emissive.set(0x874012);
 meshes['windows-box'].material.emissive.set([0,0x472515,0xd58439][i]);if(downtown)meshes['signs-box'].material.emissive.set([0,0x792720,0xe74729][i]);else meshes['windows-tri'].material.emissive.set([0,0x512f44,0x268ee3][i]);
 document.body.style.background=['','radial-gradient(ellipse at 40% 70%,#ffdeaa,#d5a396 60%,#868ba1)','radial-gradient(ellipse,#425474,#111c35)'][i];
 $('#scale').style.color=i===2?'white':'';renderer.shadowMap.needsUpdate=true;
});
$('#sky button').click();mark('#season',0);focus(0);v={...target};resize();addEventListener('resize',resize);
$('#guide').onclick=()=>{if(walk){stop();return}walk=true;$('#guide').textContent='산책 종료　×';focus(1)};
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
const closeups=downtown?[
 ['편의점 거리',-711,5,-9,120,.03,.46],
 ['나카스 야타이',naka(15)+66,5,15,85,-1.1,.49],
 ['하카타역 광장',739,4,358,104,-.44,.87],
 ['캐널시티 분수',178,5,76,157,-1,.86],
 ['횡단보도',crossX,4,crossZ,79,.3,.76]
]:[
 ['해변 데크',-718,4,-354,121,2.96,.56],
 ['벚꽃길',-475,5,-189,104,.55,.72],
 ['타워 광장',-475,4,-42,109,-.8,.62],
 ['횡단보도',crossX,4,crossZ,79,.35,.8]
];
if(downtown)shopTypes.forEach(([name],i)=>closeups.push([name,-758+i*47,5,-9,32,.09,.28]));
const picker=$('#street');
if(downtown)closeups.push(
 ['야타이 보행로',naka(42)+55,4,42,88,-.95,.83],
 ['버스 승강장',739,6,292,129,-1.24,.78],
 ['택시 승강장',739,6,466,123,-1.37,.83],
 ['하카타 한큐 · KITTE',771,27,519,208,-2.14,.68]
);
closeups.forEach(([label],i)=>{
 const option=document.createElement('option');option.value=String(i);option.textContent=label;picker.append(option);
});
picker.onchange=()=>{
 if(picker.value==='')return;
 const [,x,y,z,width,a,p]=closeups[Number(picker.value)];
 manual();target={x,y,z,width:width*Math.max(1,innerWidth/innerHeight*.72),a,p};
 if(lightMode)tip.textContent="보행자와 상점은 경량 모드를 끄면 보여요.";
 picker.value='';wake();
};
function manual(){stop();active=-1;mark('#places',-1)}
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
function zoom(f){manual();target.width=clamp(target.width*f,26,6500)}
$('#plus').onclick=()=>zoom(.65);$('#minus').onclick=()=>zoom(1.54);
$('#north').onclick=()=>{manual();target.a=Math.round(v.a/(Math.PI*2))*Math.PI*2};
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-220,220)*.0018))};
canvas.oncontextmenu=e=>e.preventDefault();
const pts=new Map();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e)};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>pts.delete(e.pointerId);
canvas.onpointermove=e=>{
 const prev=pts.get(e.pointerId);if(!prev)return;
 let dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;pts.set(e.pointerId,e);manual();
 if(pts.size>1||e.buttons===2||e.shiftKey){
 if(pts.size>1){const other=[...pts.values()].find(p=>p.pointerId!==e.pointerId),dist=p=>Math.max(1,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));zoom(dist(prev)/dist(e));dx/=2;dy/=2}
 const unit=v.width/innerWidth,c=Math.cos(v.a),s=Math.sin(v.a);dy/=Math.sin(v.p);
 target.x=clamp(target.x-unit*(dx*c+dy*s),-1100,1100);target.z=clamp(target.z-unit*(dy*c-dx*s),-830,830);
 }else{target.a-=dx*.006;target.p=clamp(target.p+dy*.005,.18,1.566)}
};
$('#photo').onclick=()=>{
 const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;
 const ctx=out.getContext('2d');ctx.fillStyle=['#e6ebea','#efc4a4','#172440'][sky];ctx.fillRect(0,0,out.width,out.height);ctx.drawImage(canvas,0,0);
 const a=document.createElement('a');a.download=downtown?'Fukuoka-Hakata-Tenjin.png':'Fukuoka-Momochi.png';a.href=out.toDataURL();a.click()
};
let pending=false;
function wake(){
 if(!pending&&!document.hidden){pending=true;requestAnimationFrame(frame)}
}
for(const event of ['click','wheel','resize','visibilitychange','pageshow'])window.addEventListener(event,wake,true);
canvas.addEventListener('pointermove',e=>{if(pts.size)wake()});
function frame(now){
 pending=false;
 if(document.hidden)return;
 const dt=Math.min((now-stamp)/1000,.1);
 if(stamp&&dt<(lightMode ? .04 : .022)){wake();return}
 stamp=now;
 if(running){
 if(downtown)transit(dt*speed);
 for(const [m,s] of vehicles){m.position.x+=s*dt*speed;if(m.position.x>1060)m.position.x=-1060;if(m.position.x< -1060)m.position.x=1060}
 if(walk){clock+=dt;target.a+=dt*.065;if(clock>8)focus(active%(stops.length-2)+1)}
 }
 let moving=false;
 for(const k in v){
  const diff=target[k]-v[k];
  if(Math.abs(diff)<(k==='a'||k==='p' ? .0001 : .02))v[k]=target[k];
  else{moving=true;v[k]+=diff*(1-Math.exp(-dt*5))}
 }
 updateCars();
 details(v.width);
 pedestrians(running?dt*speed:0);
 shadow.visible=!lightMode;
 const {x,y,z,a,p,width}=v,h=width*innerHeight/innerWidth;
 camera.left=-width/2;camera.right=width/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();
 camera.position.set(x+3700*Math.sin(a)*Math.cos(p),y+3700*Math.sin(p),z+3700*Math.cos(a)*Math.cos(p));camera.lookAt(x,y,z);
 $('#north i').style.transform='rotate('+a+'rad)';
 const scale=[500,200,100,50,20,10,5,2,1].find(m=>m*innerWidth/width<100)||1;
 $('#scale').textContent=scale+' m';$('#scale').style.width=scale*innerWidth/width+'px';
 renderer.render(scene,camera);
 if(!canvas.dataset.overview)canvas.dataset.overview=JSON.stringify(renderer.info.render);
 canvas.dataset.idle=String(!running&&!moving);
 if(running||moving)wake();
}
if(downtown)transit(0);
frame(performance.now());
})();