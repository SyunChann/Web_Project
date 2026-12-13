// Fukuoka (RJFF) 16L/34R and 16R/34L. Threshold positions from OurAirports
// https://ourairports.com/data/ (public domain). Same origin as tour.js.
window.fukuokaAirport=(()=>{
 const xy=(lat,lon)=>[(lon-130.408)*92800,(33.59-lat)*110920];
 const a=xy(33.596901,130.442993),b=xy(33.575001,130.457993);
 const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
 const angle=Math.atan2(b[0]-a[0],b[1]-a[1]),s=Math.sin(angle),c=Math.cos(angle);
 const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
 const local=(a,b)=>[c*(a-x)-s*(b-z),s*(a-x)+c*(b-z)];
 const left=local(...xy(33.59597,130.441223)),right=local(...xy(33.576405,130.45459));
 const runways=[{u:0,v:0,length:2800,top:'16L',end:'34R'},
  {u:(left[0]+right[0])/2,v:(left[1]+right[1])/2,length:2500,top:'16R',end:'34L'}];
 // Local ground tracks, in seconds. Reuse the same arcs for the painted lines.
 const half=Math.PI/2;
 const ease=t=>t*t*(3-2*t);
 function departure(t){
  let u=320,v=-984.25,h=half,y=2.43,status='주기장 대기',pitch=0;
  if(t<9)return {u,v,h,y,status,pitch};
  if(t<32){
   const d=(74+47*half)*ease((t-9)/23),q=Math.max(0,d-74)/47;
   u=320-Math.min(74,d)-47*Math.sin(q);
   v+=47*(1-Math.cos(q));h+=q;status='푸시백';
  }else if(t<112){
   const d=398.75+44*half+73;
   const travel=Math.max(0,Math.min(64,t-35));
   const r=travel<6?travel**2/12:travel>58?58-(64-travel)**2/12:travel-3;
   const s=d*r/58,q=Math.min(half,Math.max(0,s-398.75)/44);
   u=155+44*Math.cos(q)-Math.max(0,s-d+73);
   v=-937.25-Math.min(398.75,s)-44*Math.sin(q);
   h=Math.PI+q;status=t<35?'견인 해제':t<99?'유도로 이동':'활주로 진입 대기';
  }else if(t<128){
   const d=(38+44*half)*((t-112)/16)**1.4,q=Math.max(0,d-38)/44;
   u=82-Math.min(38,d)-44*Math.sin(q);v=-1336-44*Math.cos(q);
   h=3*half+q;status='활주로 진입';
  }else{
   const s=t-128,d=9.37*s+1.07*s*s;
   u=0;v=-1336+d;h=0;
   y+=Math.max(0,d-1580)*.117;
   pitch=Math.min(1,Math.max(0,(d-1470)/150))*.108;
   status=y>3?'상승 중':'이륙 활주';
  }
  return {u,v,h,y,status,pitch};
 }
 function arrival(t){
  const x=runways[1].u;
  let u=x,v,h=0,y=2.43,pitch=0;
  if(t<60){
   v=926-8*(60-t)-.69*(60-t)**2;
   y+=Math.max(0,-890-v)*.071;pitch=y>3?-.056:0;
  }else{
   const r=(305+x)/2,end=2*r*half+1154.8-48+48*half+94.5;
   const s=Math.min(end,(t-60)*8);
   const q=Math.min(half,s/r),p=Math.min(half,Math.max(0,s/r-half));
   const d=Math.max(0,s-r*Math.PI),a=Math.min(half,Math.max(0,d-1106.8)/48);
   u=x-r*(1-Math.cos(q)+Math.sin(p))-48*(1-Math.cos(a))-Math.max(0,s-end+94.5);
   v=926+r*(Math.sin(q)+Math.cos(p)-1)-Math.min(d,1106.8)-48*Math.sin(a);
   h=-q-p+a;
  }
  return {u,v,h,y,pitch};
 }
 return {point,local,angle,runways,departure,arrival};
})();

// Eastern Fukuoka. World units are approximately one metre, X east / Z south.
window.buildAirportDistrict=function({part,rect,tree,trail,sign,poolLight,frontages,streetLamp,bench}){
 const data=window.fukuokaData;
 const ink='#263944',white='#eeeadd',steel='#73898f',glass='#587d8b',red='#bc4e3b',grass='#909f67',asphalt='#60696c';
 let seed=7231;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const fine=(x,y,z,w,h,d,c,rot=0)=>part(x,y,z,w,h,d,c,rot,'box','fine');
 function stripe(a,b,width,base,thick,paint,level='city',extra=0){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const length=Math.hypot(dx,dz);
  if(length<.05)return;
  part(a[0]+dx/2,base,a[1]+dz/2,width,thick,length+extra,paint,Math.atan2(dx,dz),'box',level);
 }
 const roadPaths=[];
 function along(points,dx){
  return points.map(([x,z],i)=>{
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
   const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
   return [x+(b[1]-a[1])*dx/l,z-(b[0]-a[0])*dx/l];
  });
 }
 function street(points,w=16,major=false){
  roadPaths.push({points,width:w});
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],len=Math.hypot(a[0]-b[0],a[1]-b[1]);
   stripe(a,b,w+6,2,.88,'#c9c4b8','city',2);
   stripe(a,b,w,2.88,.77,asphalt,'city',1.5);
   if(major){
    stripe(a,b,.29,3.66,.04,'#e0ba68','trim');
    const angle=Math.atan2(b[0]-a[0],b[1]-a[1]),c=Math.cos(angle),s=Math.sin(angle);
    for(let t=9;t<len-9;t+=14)for(const dir of [-1,1]){
     fine(a[0]+s*t+c*dir*w*.25,3.67,a[1]+c*t-s*dir*w*.25,.21,.04,5,white,angle);
    }
   }
  }
 }
 function pavement(points,width,tag,count=11){
  const path=trail(points,3.87,width,count,'#d8d3c6');
  path.airportPath=tag;
  for(let i=1;i<points.length;i++){
   stripe(points[i-1],points[i],width,2,1.68,'#b6b4ab','city',.18);
  }
  return path;
 }

 const {point,local,angle,runways}=window.fukuokaAirport;
 // u is cross-runway distance, v is distance along the runway from its midpoint.
 function slab(u,y,v,w,h,d,color,level='city',rotation=0,shape='box'){
  const [x,z]=point(u,v);
  part(x,y,z,w,h,d,color,angle+rotation,shape,level);
 }
 const light=(u,y,v,w,h,d,c,level='lights')=>slab(u,y,v,w,h,d,c,level);
 function apron(u,v,w,d){
  slab(u,2.22,v,w,.12,d,'#a5a49d');
  for(let k=-w/2+30;k<w/2;k+=30)slab(u+k,2.342,v,.13,.018,d,'#898e8e','trim');
  for(let k=-d/2+24;k<d/2;k+=24)slab(u,2.342,v+k,w,.018,.13,'#898e8e','trim');
 }
 slab(-60,2,0,1360,.18,3220,grass);
 // Use the extracted taxiway curves. The apron and runways have separate surface heights.
 for(const [,line] of data.taxiway){
  for(let k=1;k<line.length;k++){
   const a=line[k-1],b=line[k];
   if(Math.hypot(b[0]-a[0],b[1]-a[1])<.6)continue;
   stripe(a,b,24,2.28,.08,'#7e8582','city',2.7);
   stripe(a,b,.49,2.37,.015,'#f2c758','trim',.16);
  }
 }
 for(const {u,v,length,top,end} of runways){
  // Parallel taxiways, rapid exits, runway edge lights and threshold stripes.
  slab(u,2.22,v,64,.2,length,'#50585c');
  for(const d of [-1,1]){
   slab(u+d*29,2.43,v,1.02,.055,length,white);
   for(let p=-length/2+10;p<length/2;p+=49)
    light(u+d*32,2.46,v+p,1.55,.6,1.55,'#fff4b3','beacons');
   for(let j=1;j<=6;j++)for(const s of [-1,1])
    slab(u+s*(j*3.46+2),2.44,v+d*(length/2-26),2.08,.04,39,white);
   for(let j=0;j<3;j++)for(const s of [-1,1])
    slab(u+s*15,2.44,v+d*(length/2-180-j*135),j===1?7:3.4,.06,33,white);
  }
  for(let p=-length/2+133;p<length/2-98;p+=56)slab(u,2.44,v+p,1.2,.06,29,white);
  const taxi=u< -75?-320:214;
  for(let p=-length/2+20;p<length/2;p+=44)
   light(taxi,2.44,v+p,1.54,.38,1.54,'#2569bf','taxiway');
  // Runway designators, legible from the approaching aircraft.
  const glyph={1:'010110010010111',6:'111100111101111',3:'111001111001111',4:'101101111001001',L:'100100100100111',R:'110101110101101'};
  for(const d of [-1,1])for(const [j,char] of [...(d<0?top:end)].entries()){
   const pattern=glyph[char];
   for(let k=0;k<15;k++)if(pattern[k]==='1')
    slab(u+d*((j-1)*12.6+(k%3-1)*3.21),2.44,v+d*(length/2-80+(Math.floor(k/3)-2)*5),3.27,.05,5.03,white,'trim');
  }
 }

 const planes=[],views=[],traffic=[];
 const stops=[];
 function terminal(u,v,length,international){
  const dir=international?-1:1;
  const type=international?'intl':'dom';
  const depth=international?105:86,h=international?29:22;
  const face=u+dir*depth/2,lane=face+dir*44,back=u-dir*depth/2;
  const name=international?'FUKUOKA  •  INTERNATIONAL':'FUKUOKA  •  DOMESTIC';
  const gates=international?5:10;
  apron(u-dir*58,v,depth+242,length+72);
  slab(u,2.35,v,depth,h,length,'#c6c7c4');
  for(let i=0;i<3;i++){
   const y=4+i*(h-3)/3;
   slab(u,y,v,depth+1.2,(h-3)/3-1.36,length+1,glass,'city',0);
   slab(u,y+.12,v,depth+1.35,(h-3)/3-1.9,length+1.6,glass,'windows');
  }
  for(let k=-length/2;k<length/2;k+=9){
   slab(face+dir*.76,2.39,v+k,1.24,h,.63,'#e0e4de','trim');
   slab(back-dir*.76,2.39,v+k,1.1,h,.58,'#e0e4de','trim');
  }
  slab(u,h+2.35,v,depth+7,2.2,length+5,white);
  for(let k=-length/2+8;k<length/2;k+=17){
   if(!international&&Math.abs(v+k+1300)<86)continue;
   slab(u,h+4.52,v+k,depth*.89,.82,15,'#bbc7c6','trim');
   slab(u,h+5.34,v+k,depth*.42,.46,9,'#6a919c','trim');
  }
  // Glazed clerestories, roof ribs and the international entrance hall.
  if(international){
   for(let k=-5;k<=5;k++){
    const t=v+k*33;
    slab(u,36,t,54,3.3,28,glass,'windows');
    slab(u,39.3,t,56,.64,30,white);
    for(let j=-3;j<=3;j++)slab(u+j*7,39.94,t,.36,.36,30,steel,'trim');
    slab(face-7,11,t,15,1.22,31,white);
    for(const d of [-1,1])slab(face-13,12,t+d*13,.6,15,.6,white,'trim');
   }
   views.push(['국제선 출입구',...place(face-4,8,v),84,angle-1.53,.23]);
  }
  for(let i=0;i<gates;i++){
   const t=v+(i-(gates-1)/2)*(length-45)/gates;
   slab(back-dir*16,6,t,32,4.2,5,'#7f948f');
   slab(back-dir*16,10.2,t,33,.36,5.74,white);
   for(const s of [-1,1]){
    slab(back-dir*16,7.25,t+s*2.52,30,2.14,.14,glass,'windows');
    for(let k=3;k<32;k+=4)slab(back-dir*k,7,t+s*2.64,.21,2.68,.2,white,'trim');
   }
   slab(back-dir*33,9.46,t,5.4,.6,7,white);
   sign(...place(back-dir*35.57,8.21,t),String(i+1).padStart(2,'0'),'#17384f',angle-dir*Math.PI/2,4.5,.45);
   for(const pos of [6,22])slab(back-dir*pos,2.43,t,1.1,3.69,1.65,steel);
   slab(back-dir*33,3.97,t,5,5.48,6.62,white);
   slab(back-dir*33,2.45,t,3.41,1.52,4.64,ink);
   slab(back-dir*66,2.4,t+6,69,.04,.56,'#e1b44a','trim');
   if(i%4!==1)planes.push([back-dir*48,t+6,dir*Math.PI/2,[red,'#2964a7','#445b79','#c76a22'][i%4]]);
   for(let k=0;k<3;k++){
    const n=t-6-k*3;
    slab(back-dir*12,2.45,n,4.6,1.26,1.93,white,'trim');
    slab(back-dir*11,3.71,n,1.47,.88,1.95,ink,'trim');
   }
  }
  slab(face+dir*8,10,v,17,.88,length*.9,'#bdcdcb');
  for(let k=-length*.43;k<=length*.43;k+=18){
   slab(face+dir*14,3.8,v+k,.59,6.2,.59,steel);
   light(face+dir*11,9.6,v+k,1.26,.32,14,'#fff0c5');
   const [x,z]=point(face+dir*12,v+k);
   poolLight(x,3.97,z,25,23,'#ffda90');
  }
  slab(face+dir*1.6,h-7,v,1.15,9.7,98,'#123853');
  sign(...place(face+dir*2.29,h-2,v),name,'#123853',angle+dir*Math.PI/2,96,.092);
  const limits=[v-length/2+16,v+length/2-16];
  const walk=limits.map(k=>point(face+dir*8,k));
  pavement(walk,12,type,46);
  for(let i=-3;i<=3;i++){
   const t=v+i*length*.116;
   slab(face+dir*2.1,3.5,t,1.27,5.5,11,ink,'trim');
   slab(face+dir*2.8,3.5,t,.28,5.42,8,'#7798ab','trim');
   sign(...place(face+dir*3.12,8,t),String(i+4)+'   '+(i%2?'ARRIVALS':'DEPARTURES'),'#134d5b',angle+dir*Math.PI/2,10,.162);
   for(const side of [-1,1]){
    slab(face+dir*2.99,3.86,t+side*1.97,.11,3.1,.11,white,'fine');
    slab(face+dir*3.02,5.21,t+side*2,.06,.14,3.8,white,'fine');
    slab(face+dir*1.6,3.87,t+side*6.42,1.1,3.27,1.63,ink,'fine');
    light(face+dir*2.18,4.85,t+side*6.42,.1,1.81,1.31,'#8fe4ef');
   }
   const [x,z]=point(face+dir*11,t+7);
   bench(x,z,3.87);
  }
  for(const [k,t] of limits.entries()){
   const [x,z]=point(face+dir*8,t);
   if(!k)views.push([international?'공항 국제선':'공항 국내선',...place(face,15,v),244,angle+dir*1.25,.47]);
   streetLamp(x,z,3.87);
  }
  const curb=face+dir*26;
  street([point(curb,v-length*.5),point(curb,v+length*.5)],19,true);
  for(let k=-3;k<=3;k++)slab(curb,3.72,v-30+k*1.27,18,.045,.7,white,'trim');
  for(let k=-2;k<=2;k++){
   slab(lane,2.19,v+k*31,6.4,1.89,24,white,'trim');
   slab(lane,4.08,v+k*31,4.97,3.11,20,glass,'trim');
   slab(lane,7.18,v+k*31,6.5,.42,24,'#c3d6d1','trim');
   const [x,z]=point(lane+dir*6,v+k*31);
   tree(x,z,8,2.38);
  }
  stops.push({curb,v,length,dir,face});
 }
 function place(u,y,v){const [x,z]=point(u,v);return [x,y,z]}

 // The terminals are on opposite sides of the runway pair. The shuttle uses
 // the northern perimeter road, not a shortcut over the runway.
 terminal(-548,-163,404,true);
 terminal(411,-1330,800,false);
 // North concourse adjoining the international hall.
 apron(-448,-492,176,260);
 slab(-497,2.35,-487,48,13,244,white);
 slab(-497,6.4,-487,49,6,245,glass,'windows');
 slab(-497,15.35,-487,51,1.18,247,white);
 for(let i=0;i<4;i++){
  const t=-399-58*i;
  slab(-461,6,t,26,4,5,steel);
  slab(-448,2.37,t,4,7.6,5,white);
  if(i!==2)planes.push([-429,t+5,-Math.PI/2,i?red:'#2a719f']);
 }
 const [west,east]=stops;
 const perimeter=[
  point(west.curb,west.v+west.length*.47),point(west.curb,west.v),point(west.curb,west.v-west.length*.47),
  point(-597,-575),point(-575,-988),point(-562,-1360),point(-438,-1582),
  [2776,-1006],[2906,-1138],[3102,-1286],[3376,-1337],[3440,-1326],
  point(east.curb,east.v-east.length*.47),point(east.curb,east.v),point(east.curb,east.v+east.length*.47)
 ];
 street(perimeter.slice(2,-2),19,true);
 traffic.push({points:[...along(perimeter,-3.8),...along(perimeter,3.8).reverse()],
  shuttle:true,platforms:[1,perimeter.length-2],speed:14.4});
 // A landside approach to the international terminal from Higashi-Hie.
 const entrance=point(west.curb,west.v-west.length*.5+60);
 const feeder=[[2758,-79],[2861,37],[3011,161],[3157,363],[entrance[0]-54,entrance[1]+29],entrance];
 street(feeder,19,true);
 const outerAccess=[[2370,-296],[2422,-409],[2588,-597],[2746,-787],[2776,-1006]];
 street(outerAccess,14,true);
 const highway=[...along(feeder,3.57),...along(feeder,-3.57).reverse()];
 traffic.push({points:highway,speed:10.2});
 for(const {curb,v,dir,face} of stops){
  // Parked taxis use a separate lay-by beyond the two shuttle lanes.
  const bus=curb-dir*11.8;
  slab(bus,2.34,v+64,4.6,1.31,65,asphalt);
  for(let j=-2;j<=2;j++){
   slab(bus,3.7,v+64+j*10,2.48,1.36,5.46,j%2?ink:white,'trim');
   slab(bus,5.06,v+64+j*10,2.43,.96,3.54,glass,'trim');
   slab(bus,6.02,v+64+j*10,.82,.4,.43,'#ffbb45','lights');
  }
  for(let j=-2;j<=2;j++){
   const d=point(face+dir*10,v+j*61);
   streetLamp(d[0],d[1],3.85);
  }
 }
 // Control tower, service hangars, cargo bays and jet bridges.
 slab(242,2.32,-186,17,49,17,'#d8d5d0');
 slab(242,51,-186,24,4,24,white);
 slab(242,55,-186,26,7,26,glass,'windows');
 slab(242,62,-186,27,2,27,white);
 slab(242,64,-186,.85,15,.85,red);
 light(242,79,-186,1.7,1.3,1.7,red,'beacons');
 for(let i=0;i<6;i++){
  const t=33+i*173;
  apron(305,t,280,165);
  const cargo=i%2===1;
  slab(361,2.41,t,122,17,135,cargo?'#b8bec2':white);
  if(cargo){
   slab(361,22.41,t,57,5.42,102,glass,'windows');
   slab(361,27.83,t,60,.82,105,white);
   for(let k=-3;k<=3;k++){
    const z=t+k*17;
    slab(295,2.46,z,5,6,11,ink);
    slab(285,2.55,z,15,4.1,4.78,k%2?white:'#637e93','trim');
    slab(276,2.55,z,3,3.65,4.66,red,'trim');
    slab(274.4,4.59,z,.34,1.27,4.1,glass,'trim');
   }
  }else for(let k=-4;k<=4;k++)slab(361,22.41,t+k*14,95,1.17,7,'#abc5cd','trim');
  sign(...place(297.39,17.18,t),(cargo?'CARGO  ':'HANGAR  ')+(i+1),'#25415c',angle-Math.PI/2,30,.12);
  slab(361,19.41,t,125,3,138,'#889ba4');
  slab(299,2.5,t,3,13,121,'#4c5f65');
  for(let j=-4;j<=4;j++)slab(297,2.5,t+j*14,.7,13,.91,steel,'trim');
 }
 // The public roof terrace looks west across the domestic apron.
 function terrace(){
  const u=387,v=-1300,y=26.55;
  slab(u,y,v,35,.72,152,'#986c4c');
  for(let i=-74;i<=74;i+=2)slab(u,y+.72,v+i,35,.055,1.89,i%4?'#c89f73':'#d0ac81','trim');
  for(const s of [-1,1]){
   slab(u+17*s,28.76,v,.14,.16,152,steel);
   slab(u,28.76,v+75.7*s,34,.16,.14,steel);
   for(let i=-75;i<=75;i+=3)slab(u+s*17,27.28,v+i,.1,1.5,.1,steel,'trim');
   for(let i=-16;i<=16;i+=4)slab(u+i,27.28,v+s*75.7,.1,1.5,.1,steel,'trim');
  }
  for(let i=-3;i<=3;i++){
   const t=v+i*19;
   for(const k of [-1,1])slab(u+4,27.28,t+k*5,.34,4.25,.34,ink);
   slab(u+8,31.53,t,11,.32,12,white);
   for(let j=-2;j<=2;j++)slab(u+8+j*2,31.85,t,1.77,.12,11,'#506e7d','trim');
   slab(u+8,27.28,t,1.4,.64,7,'#a96d40','trim');
   slab(u+8.63,27.92,t,.14,.68,7,'#a96d40','trim');
   light(u+6,31.37,t,.36,.16,9,'#ffdd99');
   slab(u-15,27.28,t,.38,1.19,.38,ink,'fine');
   slab(u-15,28.47,t,.88,.44,.68,steel,'fine');
  }
  const path=trail([point(u-9,v-69),point(u-9,v+69)],27.36,5,17,'#ccad8a');
  path.airportPath='roof';
  views.push(['국내선 전망 데크',...place(u,29,v),111,angle-1.24,.57]);
 }
 terrace();

 // Split-level garages are set behind the curb, clear of the shuttle circuit.
 function garage(u,v,dir,floors){
  const face=u-dir*22;
  slab(u,2.36,v,44,.46,128,steel);
  for(let i=0;i<floors;i++){
   const y=2.82+i*3.65;
   slab(u,y,v,44,.45,128,white);
   slab(u,y+.46,v,39,3.18,124,ink);
   for(const s of [-1,1]){
    slab(u+s*21.9,y+.46,v,.25,.7,128,steel,'trim');
    for(let k=-5;k<=5;k++)light(u+s*20.1,y+3.13,v+k*11,.34,.13,5.1,'#e1ecfa');
   }
  }
  const roof=2.82+floors*3.65;
  slab(u,roof,v,44,.5,128,asphalt);
  for(let k=-8;k<=8;k++)for(const s of [-1,1]){
   slab(u+s*21.4,2.85,v+7.9*k,1.1,roof-1,1.1,white,'trim');
   slab(u+s*13,roof+.53,v+k*3.42,7,.06,.13,white,'trim');
   if(k%3===s||k%4===0)continue;
   const t=v+k*3.42+1.71;
   slab(u+s*13,roof+.55,t,5,.91,2.15,[white,red,'#618bb0',ink][(k+9+s)%4],'trim');
   slab(u+s*13,roof+1.46,t,3.1,.68,2,glass,'trim');
  }
  slab(u,roof+.5,v-48,31,4,15,white);
  slab(face-dir*2,2.4,v,6,roof+2,13,'#206587');
  slab(face-dir*5.1,3,v,.5,roof-3,8,glass,'windows');
  sign(...place(face-dir*5.5,roof-1,v),'P  '+(dir<0?'INTL':'DOM'),'#185079',angle-dir*Math.PI/2,12,.4);
 }
 garage(-693,-101,-1,4);
 garage(553,-1140,1,5);
 views.push(['국제선 주차동',...place(-693,12,-101),177,angle+.96,.68]);

 // Operations centre and rescue station between the domestic gates and cargo.
 function office(u,v,w,d,floors,label){
  const h=floors*4;
  slab(u,2.4,v,w,h,d,'#d3d4cb');
  for(let i=0;i<floors;i++)slab(u,3.6+i*4,v,w+.34,2.38,d+.34,glass,'windows');
  for(let k=3;k<d;k+=6)slab(u-w/2-.4,2.4,v-d/2+k,.72,h,.54,white,'trim');
  slab(u,h+2.4,v,w+2,.65,d+2,white);
  slab(u,h+3.05,v-11,w*.56,3.6,14,steel);
  for(let i=0;i<5;i++)slab(u,h+3.05,v+5+i*4,6,1.88,3.4,'#9ca5a6','trim');
  slab(u-w/2-3,6.4,v,6,.5,21,white);
  sign(...place(u-w/2-.96,h+.36,v),label,'#214563',angle-Math.PI/2,27,.145);
 }
 office(344,-203,64,94,5,'FUK  OPERATIONS');
 office(364,-785,72,130,4,'AIRPORT SERVICES');
 slab(298,2.38,-206,32,7,14,steel);
 slab(255,2.38,-186,58,9,56,'#c1c8c8');
 slab(255,5.77,-186,59,3.6,57,glass,'windows');
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  slab(242+12.8*Math.sin(a),64,-186+12.8*Math.cos(a),.32,1.64,.32,steel,'trim');
 }
 for(let i=-2;i<=2;i++)slab(242,52.4,-186+i*4,25,.5,.48,steel,'trim');
 views.push(['관제탑 청사',...place(259,30,-186),173,angle-1.12,.54]);
 slab(342,2.36,-524,84,14,126,'#c24b37');
 slab(342,16.36,-524,87,1.12,129,white);
 slab(354,17.48,-524,51,6,90,glass,'windows');
 slab(354,23.48,-524,54,.64,93,white);
 sign(...place(299.6,14.4,-524),'FUK  RESCUE','#a72c20',angle-Math.PI/2,31,.115);
 for(let i=-3;i<=3;i++){
  const t=-524+i*17;
  slab(299.6,2.42,t,1,10,14,ink);
  for(let k=0;k<5;k++)slab(298.96,8.1+k*.77,t,.44,.69,13.8,steel,'trim');
  const x=i%2?290:281;
  slab(x,3.36,t,12,3.1,3.9,red);
  slab(x-4,6.46,t,4,1.3,3.8,glass);
  light(x-4,7.76,t,1,.34,3.1,'#e03829');
  for(const d of [-4,1,4])slab(x+d,2.42,t,1.61,1.64,4.1,ink,'trim');
 }
 views.push(['공항 소방대',...place(305,9,-524),144,angle-1.31,.47]);
 views.push(['화물 터미널',...place(315,11,206),213,angle-1.28,.56]);
 // Follow the protected side of the shuttle route, leaving terminal entrances open.
 function fence(points){
  for(let i=1;i<points.length;i++){
   const [u,v]=points[i-1],[x,z]=points[i];
   const length=Math.hypot(x-u,z-v),rot=Math.atan2(x-u,z-v);
   const rail=(y,h,w,c,group)=>slab((x+u)/2,y,(z+v)/2,w,h,length,c,group,rot);
   rail(2.16,.37,.46,'#a3aaa3','city');
   rail(5,.13,.12,ink,'trim');
   for(let j=0;j<8;j++)rail(2.64+j*.31,.048,.054,steel,'fine');
   const n=Math.ceil(length/6);
   for(let k=0;k<n;k++){
    slab(u+(x-u)*k/n,2.49,v+(z-v)*k/n,.16,2.94,.16,'#405659','trim',rot);
   }
  }
 }
 fence([[-505,-610],[-505,-1330],[-400,-1515],[80,-1515],[140,-1810],[340,-1810],[381,-1730]]);
 fence([[-585,40],[-585,1545],[535,1545],[535,1090]]);
 fence([[535,1074],[535,-890],[422,-930]]);
 const patrol=[[480,-869],[480,1440],[430,1490],[-480,1490],[-530,1440],[-530,91]].map(p=>point(...p));
 street(patrol,10,true);
 traffic.push({points:[...along(patrol,-2.3),...along(patrol,2.3).reverse()],service:true,speed:12});
 for(const t of [-785,-524,-203,33,206,379,552,725,898])street([point(t<0?406:426,t),point(475,t)],8);
 street([point(485,1082),point(604,1082)],10);
 slab(531,2.19,1068,10,4.1,9,white);
 slab(531,4,1068,10.1,1.54,9.1,glass,'windows');
 slab(531,6.29,1068,12,.4,11,steel);
 slab(535,3.62,1082,.3,1.55,.3,red);
 for(let k=0;k<12;k++)slab(535,4.97,1076.5+k,.21,.28,1,k%2?white:red,'trim');
 for(let t=-845;t<1440;t+=75){
  slab(489,2.18,t,.28,8,.28,steel,'trim');
  light(489,10.18,t,1.2,.38,1.2,'#ffe9af');
 }
 // Link the stands to OSM taxiways A and B. Paint the curves from the flight tracks.
 function guide(track,start,end){
  let previous;
  for(let t=start;t<=end;t+=.5){
   const {u,v}=track(t),p=point(u,v);
   if(previous){
    stripe(previous,p,23,2.24,.11,'#858a87','city',1.9);
    stripe(previous,p,.46,2.391,.016,'#ffcd50','trim',.13);
   }
   previous=p;
  }
 }
 const {departure,arrival}=window.fukuokaAirport;
 guide(departure,9,32);
 guide(departure,83,99);
 guide(departure,112,128);
 guide(arrival,60,82);
 guide(arrival,219,247);
 for(const offset of [0,1.1])slab(60+offset,2.41,-1380,.47,.03,21,'#ffd154');
 for(const side of [-1,1]){
  const t=-1380+side*15;
  slab(60,2.19,t,1.1,2.2,7,red);
  sign(...place(60.6,3.34,t),'16L',red,angle+Math.PI/2,6,.31);
 }
 views.push(['활주로 대기선',...place(80,6,-1380),223,angle+.45,.54]);
 views.push(['공항 순찰로',...place(519,5,1082),166,angle+.94,.48]);
 const runwayView=point(-126,-1122);
 views.push(['활주로 · 관제탑',...place(36,17,-183),619,angle-1.25,.54]);
 views.push(['착륙 지점',runwayView[0],7,runwayView[1],368,angle+.15,.34]);

 // A grid index keeps building footprints off streets, bridges, river and apron.
 const reserved=new Set();
 const key=(i,j)=>i*1000+j;
 function clear(x,z,r){
  for(let i=Math.floor((x-r)/6);i<=Math.floor((x+r)/6);i++)
   for(let j=Math.floor((z-r)/6);j<=Math.floor((z+r)/6);j++)reserved.add(key(i,j));
 }
 function protect(path,r){
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[x,z]=path[i],n=Math.ceil(Math.hypot(x-a,z-b)/5);
   for(let j=0;j<=n;j++)clear(a+(x-a)*j/n,b+(z-b)*j/n,r);
  }
 }
 const within=([x,z])=>x>1112&&x<5388&&z> -1388&&z<2288;
 const insideAirport=(x,z,pad=0)=>{
  const [u,v]=local(x,z);
  return u> -740-pad&&u<620+pad&&v> -1610-pad&&v<1610+pad||
   u>124-pad&&u<550+pad&&v> -1810-pad&&v<= -1610;
 };
 // Keep the river banks continuous up to the edge of the eastern tile.
 // Clip the full rotated bank, including the overlap used at bends.
 function clipBank(a,b,width){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length<.05)return;
  const mx=.05+(Math.abs(dz)*width+Math.abs(dx)*2.5)/length;
  const mz=.05+(Math.abs(dx)*width+Math.abs(dz)*2.5)/length;
  let lo=0,hi=1;
  for(const [p,d,min,max] of [[a[0],dx,1100+mx,5400-mx],[a[1],dz,-1400+mz,2300-mz]]){
   if(!d){if(p<min||p>max)return;continue}
   const first=(min-p)/d,last=(max-p)/d;
   lo=Math.max(lo,Math.min(first,last));
   hi=Math.min(hi,Math.max(first,last));
  }
  if((hi-lo)*length>.05)return [lo,hi].map(t=>[a[0]+dx*t,a[1]+dz*t]);
 }
 const water=[];
 const blocked=(x,z)=>reserved.has(key(Math.floor(x/6),Math.floor(z/6)));
 const distanceTo=([x,z],[[a,b],[c,d]])=>{
  const t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1)));
  return Math.hypot(x-a-(c-a)*t,z-b-(d-b)*t);
 };
 for(const [name,points] of data.river){
  if(points.length<2||!name)continue;
  const w=/御笠|Mikasa/.test(name)?42:24;
  for(let i=1;i<points.length;i++){
   const segment=clipBank(points[i-1],points[i],w/2+8);
   if(!segment)continue;
   const [a,b]=segment;
   if(insideAirport(...a)||insideAirport(...b))continue;
   stripe(a,b,w+16,2,.17,'#759260','city',5);
   stripe(a,b,w+6,2.17,.09,'#9c998c','city',3);
   stripe(a,b,w,2.26,.27,'#398495','city',4);
   water.push([a,b]);protect([a,b],w/2+13);
  }
 }
 // Main roads follow OSM ways, with the C expressway on a separate deck.
 for(const [name,line] of data.road){
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(!within(a)||!within(b)||insideAirport(...a)||insideAirport(...b)||len<.5||len>290)continue;
   if(name!=='C'){street([a,b],name==='3'?17:12);continue}
   roadPaths.push({points:[a,b],width:12});
   stripe(a,b,11.7,11.6,1.55,'#a8a79f','city',1.6);
   stripe(a,b,10.8,13.16,.22,asphalt,'city',1.6);
   stripe(a,b,.18,13.4,.03,white,'trim');
   for(const side of [-5.45,5.45]){
    const [m,n]=along([a,b],side);
    stripe(m,n,.34,13.27,1.05,white,'trim',.72);
   }
   const n=Math.ceil(len/47);
   for(let k=0;k<n;k++){
    const t=(k+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
    if(water.every(s=>distanceTo([x,z],s)>32)&&!roadPaths.some(r=>r.width!==12&&r.points.slice(1).some((p,j)=>distanceTo([x,z],[r.points[j],p])<r.width/2+2)))
     part(x,2,z,2.3,9.6,2.3,'#aba798');
   }
  }
 }
 // A continuous surface from the Chikushi exit to the river and Higashi-Hie.
 const boulevard=[[1102,227],[1290,227],[1500,223],[1720,208],[1900,181],[2115,120],[2275,71],[2457,5],[2642,8],[2758,-79]];
 street(boulevard,26,true);
 const paths=[boulevard,[[1102,-64],[1333,-64],[1630,-94],[1850,-142],[2110,-185],[2370,-296]],
 [[1102,610],[1380,610],[1600,594],[1870,532],[2120,460],[2450,368],[2670,313]],
 [[1102,757],[1470,757],[1760,688],[1970,654],[2150,600],[2310,541],[2490,480],[2740,445]],
 [[1102,-321],[1520,-321],[1830,-385],[2070,-484],[2330,-534]],
 [[1102,-447],[1410,-447],[1740,-510],[2130,-678]],
 [[1102,-672],[1370,-672],[1660,-805],[2110,-982]]];
 for(const path of paths.slice(1))street(path,15,true);
 const spine=along(boulevard,17.3);
 pavement(spine,6,'east',36);
 for(let i=0;i<boulevard.length-1;i++){
  const [x,z]=spine[i];
  streetLamp(x,z,3.87);
  if(i>0)tree(x+19,z-9,8.5,2.15);
 }
 const cars=[...along(boulevard,5),...along(boulevard,-5).reverse()];
 traffic.push({points:cars,speed:13});
 for(let i=1;i<paths.length;i++){
  const a=paths[i];
  traffic.push({points:[...along(a,3.1),...along(a,-3.1).reverse()],speed:10+i*.8});
 }
 const river=data.river.find(([name,p])=>name==='御笠川'&&p.some(q=>q[1]<0));
 let bridge;
 for(const [a,b] of river?.[1].slice(1).map((p,i)=>[river[1][i],p])||[]){
  for(let i=1;i<boulevard.length;i++){
   const [x,z]=boulevard[i-1],[c,d]=boulevard[i];
   const dx=c-x,dz=d-z,rx=b[0]-a[0],rz=b[1]-a[1];
   const t=((a[0]-x)*rz-(a[1]-z)*rx)/(dx*rz-dz*rx);
   if(t>=0&&t<=1&&distanceTo([x+dx*t,z+dz*t],[a,b])<.01)
    bridge=[x+dx*t,z+dz*t,Math.atan2(-dz,dx)];
  }
 }
 if(bridge){
  const [x,z,yaw]=bridge;
  for(const k of [-1,1]){
   const h=3.9;
   part(x,h,z+k*14.3,81,.28,.38,steel,yaw);
   part(x,h+1.23,z+k*14.3,81,.17,.24,steel,yaw);
   for(let m=-40;m<=40;m+=4)part(x+m,h,z+k*14.3-m*Math.tan(yaw),.16,1.33,.16,steel);
   part(x+k*17,2,z-k*17*Math.tan(yaw),4,1.08,30,'#93887a',yaw);
  }
  views.push(['미카사강',x,5,z,178,-.55,.71]);
 }
 // Extend neighbourhood streets from Hakata towards the lower-rise airport area.
 for(let i=0;i<11;i++){
  const x=1240+i*142;
  const a=[[x-105,-1255],[x-68,-677],[x,-126],[x+44,411],[x+146,1280],[x+182,2250]];
  for(let j=1;j<a.length;j++){
   if(j===4&&x>1900&&x<2320)continue;
   if(!insideAirport(...a[j],20)&&!insideAirport(...a[j-1],20))street([a[j-1],a[j]],9);
  }
 }
 for(const z of [-1130,-951,923,1110,1293,1517,1685,1920,2133]){
  let end=3100;
  while(end>1200&&insideAirport(end,z,65))end-=64;
  if(z>880&&z<1100)street([[1102,z],[1780,z],[1970,z+80]],12);
  else street([[1102,z],[1780,z],[end,z-92]],12);
 }
 for(const {points,width} of roadPaths)protect(points,width/2+3);
 // Retain the park's diagonal outline and its tree-lined walk in Sanno.
 for(const [name,ring] of data.parks){
  if(!ring.every(within))continue;
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  const x=(Math.max(...xs)+Math.min(...xs))/2,z=(Math.max(...zs)+Math.min(...zs))/2;
  const park=name==='山王公園',w=park?196:(Math.max(...xs)-Math.min(...xs))*.71,d=park?278:(Math.max(...zs)-Math.min(...zs))*.7;
  if(insideAirport(x,z,75)||w<22||d<22)continue;
  part(x,2,z,w,.12,d,'#91b365',park?-.765:0);
  for(let m=-w/2;m<=w/2;m+=11)for(let n=-d/2;n<=d/2;n+=11){
   const c=park?.721:1,s=park?.693:0,px=x+c*m-s*n,pz=z+s*m+c*n;
   if(!blocked(px,pz)&&Math.abs(m)>10&&random()<.28)tree(px,pz,7+random()*8,2.12);
   clear(px,pz,6);
  }
  if(park){
   const route=[[x+85,z-88],[x,z],[x-85,z+88]];
   trail(route,2.24,7,22);
   views.push(['산노 공원',x,5,z,286,.57,.67]);
  }
 }
 // Shops are open towards the sidewalk and are spaced along both sides of the river.
 const frontageSites=[];
 // Snap real shop locations to nearby free lots, preserving a clear entrance.
 const eastShops=data.shops.filter(([x,z])=>x>1130&&x<5200&&z> -1345&&z<2170);
 for(const [sx,sz,index] of eastShops){
  let site;
  for(const radius of [0,22,40,58]){
   for(const [x,z] of [[sx,sz-radius],[sx,sz+radius],[sx+radius,sz],[sx-radius,sz]]){
    if(x<1125||insideAirport(x,z,32)||blocked(x,z)||frontageSites.some(([a,b])=>Math.hypot(x-a,z-b)<100))continue;
    const side=z<sz?1:-1;
    if(roadPaths.some(r=>r.points.slice(1).some((p,j)=>distanceTo([x,z],[r.points[j],p])<r.width/2+21)))continue;
    if(water.some(s=>distanceTo([x,z],s)<44))continue;
    site=[x,z,side];break;
   }
   if(site)break;
  }
  if(!site)continue;
  const [x,z,side]=site;
  const h=10+Math.floor(random()*5)*3;
  part(x,2,z,22,h,19,'#c0b5a3',0,'box','homes');rect(x,z,23,20,steel,h+2,.45);
  frontages.push({x,z:z+side*9.5,side,w:22,source:index});
  const walkZ=z+side*16;
  trail([[x-12,walkZ],[x+12,walkZ]],2.17,5,3);
  streetLamp(x-9,z+side*13.6,2.16);
  frontageSites.push([x,z]);clear(x,z,30);
 }
 for(let x=1119;x<5390;x+=30)for(let z=-1378;z<2290;z+=30){
  const px=x+random()*3,pz=z+random()*3;
  if(insideAirport(px,pz,25)||blocked(px,pz)||[-13,0,13].some(dx=>[-13,0,13].some(dz=>blocked(px+dx,pz+dz))))continue;
  const w=14+random()*9,d=13+random()*10;
  if(px+w/2>5400||pz+d/2>2300)continue;
  if(random()<(x>2500?.12:.045)){
   if(random()<.59)tree(px,pz,8+random()*5,2.03);
   continue;
  }
  const tall=x<1800&&Math.abs(z)<835;
  const h=(tall?11:5)+Math.floor(random()**1.9*(tall?11:4))*3.42;
  const tint=['#cdc3b8','#f8eee1','#b1b2ae','#cfb49b','#ccb6ae','#aaa299'][Math.floor(random()*6)];
  const turn=Math.sin(z*.002)*.078+(x<2130?-.09:.12);
  part(px,2,pz,w,h,d,tint,turn,'box','homes');
  if(h<10&&random()<.59)part(px,h+2,pz,w+.52,3.4,d+.52,random()<.7?'#5c6a71':'#ae6944',turn,'gable');
  else{
   part(px,2+h,pz,w+.32,.62,d+.32,random()<.66?'#aab3b1':'#887d72',turn);
   part(px-w*.13,h+2.62,pz,w*.31,2.18,d*.28,white,turn,'box','trim');
  }
 }
 views.push(['하카타역 동쪽',1320,11,225,241,-.48,.49]);
 return {views,planes,traffic,stops,frontageSites};
};
