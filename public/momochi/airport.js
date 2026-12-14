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
  roadPaths.push({points,width:w,major});
 }
 function pavement(points,width,tag,count=11){
  const path=trail(points,3.87,width,count,'#d8d3c6');
  path.airportPath=tag;
  if(tag==='east'){path.bridge=true;return path}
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
 // Surfaces are batched by the renderer. Clip the actual faces so both banks
 // reach the cut edge of the model, including on oblique river crossings.
 const surfaces={water:[],land:[],field:[]};
 function face(vertices,tint){
  for(const [axis,limit,dir] of [[0,1100,1],[0,5400,-1],[2,-1400,1],[2,2300,-1]]){
   if(!vertices.length)return;
   const output=[];
   let p=vertices.at(-1);
   for(const q of vertices){
    const a=(p[axis]-limit)*dir,b=(q[axis]-limit)*dir;
    if((a<0)!==(b<0))output.push(p.map((v,i)=>v+(q[i]-v)*a/(a-b)));
    if(b>=0)output.push(q);
    p=q;
   }
   vertices=output;
  }
  const batch=tint===grass?surfaces.field:tint?surfaces.land:surfaces.water;
  for(let i=2;i<vertices.length;i++)batch.push([vertices[0],vertices[i-1],vertices[i],tint]);
 }
 // The field and fence use the same local perimeter.
 const north=[[-505,-609],[-505,-1316],[-412,-1518],[-353,-1550],[49,-1550],[91,-1592],[143,-1810],[324,-1810],[377,-1730]];
 const south=[[-580,39],[-580,1435],[-495,1538],[467,1538],[535,1468],[535,1090],[535,1074],[535,-870],[438,-930]];
 const outline=[...north,[377,-930],...south.slice().reverse(),[-505,39]];
 const fieldVertex=([u,v],y)=>place(u,y,v);
 // Split at each change in width. No triangular fans across the concave corners.
 const stations=[...new Set(outline.map(p=>p[1]))].sort((a,b)=>a-b);
 for(let i=1;i<stations.length;i++){
  const v=stations[i-1],end=stations[i],mid=(v+end)/2;
  const edges=[];
  for(const [k,[x,z]] of outline.entries()){
   const [u,t]=outline.at(k-1);
   if((z>mid)===(t>mid))continue;
   edges.push(q=>x+(u-x)*(q-z)/(t-z));
  }
  edges.sort((a,b)=>a(mid)-b(mid));
  for(let k=0;k<edges.length;k+=2){
   const l=edges[k],r=edges[k+1];
   face([[l(v),v],[r(v),v],[r(end),end],[l(end),end]].map(p=>fieldVertex(p,2.18)),grass);
  }
 }

 // Use the extracted taxiway curves. The apron and runways have separate surface heights.
 for(const [name,line] of data.taxiway){
  // The animated E2 turn is painted by guide(). Do not superimpose
  // the older shortcut on the stop bars or draw two centre lines.
  const [u,v]=local(...line[0]),[,last]=local(...line.at(-1));
  if(!name&&Math.abs(u-72)<2&&Math.abs(v+1380)<2)continue;
  const guided=name==='E2'&&u<158&&last>=-1381;
  for(let k=1;k<line.length;k++){
   const a=line[k-1],b=line[k];
   if(Math.hypot(b[0]-a[0],b[1]-a[1])<.6)continue;
   stripe(a,b,24,2.28,.08,'#7e8582','city',2.7);
   if(!guided)stripe(a,b,.49,2.37,.015,'#f2c758','trim',.16);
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
  const taxi=u< -75?-319:212;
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
  [2776,-1006],[2906,-1138],[3102,-1263],[3220,-1290],[3376,-1322],[3437,-1297],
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
 // The grass edge, gravel verge, mesh, rails and posts share one baseline.
 function fence(points){
  for(let i=1;i<points.length;i++){
   const [u,v]=points[i-1],[x,z]=points[i];
   const length=Math.hypot(x-u,z-v),rot=Math.atan2(x-u,z-v);
   const s=Math.sin(rot),c=Math.cos(rot);
   const rail=(y,h,w,color,group,offset=0)=>slab((x+u)/2+c*offset,y,(z+v)/2-s*offset,w,h,length,color,group,rot);
   rail(2.02,.195,8.6,'#ada991','city');
   rail(2.215,.12,2.5,'#989884','city');
   rail(2.335,.61,.61,'#808c89','city');
   rail(2.945,.11,.68,'#c2c6b9','city');
   rail(3.05,2.38,.042,'#374f50','chain');
   rail(5.43,.16,.17,'#435b5b','city');
   for(const y of [3.13,4.22,5.34])rail(y,.065,.08,steel,'trim');
   const n=Math.ceil(length/3.6);
   for(let k=0;k<n;k++){
    const px=u+(x-u)*k/n,pz=v+(z-v)*k/n;
    slab(px,2.93,pz,.145,2.75,.145,'#465a5b','trim',rot);
    if(k%4===0){
     slab(px,2.26,pz,.66,1.03,.65,'#aab1ac','trim',rot);
     slab(px,4.51,pz,.18,.43,.22,'#e2aa38','fine',rot);
    }
   }
  }
 }
 fence(north);
 fence(south.slice(0,6));
 fence(south.slice(6));
 for(const t of [1074,1090]){
  slab(535,2.28,t,.62,3.53,.62,ink);
  light(535,5.81,t,.54,.31,.54,'#ffc460');
 }
 // Inspection paths and a drainage swale on the city side of the fence.
 for(const [u,v,length] of [[-546,-971,665],[-619,781,1280],[568,45,1640],[568,1282,312]]){
  slab(u,2,v,29,.06,length,'#91b365');
  slab(u,2.06,v,5,.11,length,'#b4b2a0');
  slab(u+6,2.06,v,2,.08,length,'#727f78');
  for(let j=-length/2+15;j<length/2;j+=29){
   const [x,z]=point(u-9,v+j);
   tree(x,z,6+(j%7)*.25,2.06);
  }
 }
 const patrol=[[480,-869],[480,1420],[423,1480],[-465,1480],[-530,1408],[-530,91]].map(p=>point(...p));
 street(patrol,10,true);
 traffic.push({points:[...along(patrol,-2.3),...along(patrol,2.3).reverse()],service:true,speed:12});
 for(const t of [-785,-524,-203,33,206,379,552,725,898])street([point(t===-203?376:t===-785?400:t===-524?384:422,t),point(475,t)],8);
 street([point(484,1082),point(600,1082)],10);
 // Join the terminal drop-offs, garages and the cargo gate on the public side.
 const ring=[[480,-980],[510,-940],[578,-891],[600,-832],[600,1480],[506,1592],[-531,1592],[-654,1450],[-654,128],[west.curb,39],[west.curb,0]].map(p=>point(...p));
 street(ring,14,true);
 for(const [u,v,curb] of [[529,-1140,east.curb],[-668,-101,west.curb]]){
  street([point(curb,v),point(u,v)],11);
  for(const side of [-1,1])street([point(curb,v+side*51),point(u,v+side*51)],8);
 }
 for(let t=-790;t<1480;t+=174)street([point(600,t),point(725,t)],9);
 traffic.push({points:[...along(ring,3.1),...along(ring,-3.1).reverse()],speed:13.6});
 slab(531,2.19,1068,10,4.1,9,white);
 slab(531,4,1068,10.1,1.54,9.1,glass,'windows');
 slab(531,6.29,1068,12,.4,11,steel);
 slab(535,3.62,1076,.3,1.55,.3,red);
 for(const d of [-1,1]){
  slab(535+8*d,3.67,1082,.38,.045,9.5,white,'trim');
  for(let k=0;k<3;k++)slab(535+13*d,3.67,1082-2+k*2,3,.045,.28,'#edbb50','trim');
 }
 for(let k=0;k<12;k++)slab(535,4.97,1076.5+k,.21,.28,1,k%2?white:red,'trim');
 for(let t=-845;t<1440;t+=75){
  slab(489,2.18,t,.28,8,.28,steel,'trim');
  light(489,10.18,t,1.2,.38,1.2,'#ffe9af');
 }
 // Remote stands join each western taxiway spur. A shared service lane
 // links the marked bays to the patrol road without crossing taxiway B.
 for(const [i,t] of [125,317,386,547,707,826].entries()){
  apron(-418,t,160,66);
  slab(-412,2.391,t,131,.024,.38,'#eec44d','trim');
  for(const k of [-1,1]){
   slab(-432,2.39,t+k*25,86,.025,.25,white,'trim');
   slab(-475,2.39,t+k*19,.24,.025,12,white,'trim');
   slab(-458,2.39,t+k*2.7,.35,.025,5.4,'#edbf55','trim');
  }
  if(i%3!==1)planes.push([-445,t,-Math.PI/2,i%2?red:'#266393']);
  // Baggage carts and service equipment are outside the wing envelope.
  for(let j=0;j<4;j++){
   slab(-481,2.49,t+4*j-7,2.36,1.48,3.42,white,'trim');
   slab(-481,3.97,t+4*j-7,2.04,.32,3.15,steel,'trim');
  }
  slab(-493,2.38,t,1.2,17,1.2,steel);
  slab(-493,19.38,t,2,.98,6,ink,'trim');
  light(-491.93,19.46,t,.16,.81,5.8,'#fff4bd');
 }
 slab(-506,2.2,472,13,.15,805,'#747e80');
 for(const t of [96,448,866])slab(-516,2.2,t,29,.15,11,'#747e80');
 // Stand envelopes and dashed equipment lanes on the terminal aprons.
 for(const {v,dir,length,face} of stops){
  const back=face-dir*(dir>0?86:105),gates=dir>0?10:5;
  for(let i=0;i<gates;i++){
   const t=v+(i-(gates-1)/2)*(length-45)/gates+6;
   for(const s of [-1,1]){
    slab(back-dir*53,2.39,t+s*22,54,.025,.3,white,'trim');
    slab(back-dir*26,2.39,t+s*18,.26,.025,8,red,'trim');
    slab(back-dir*34,2.435,t+s*1.9,.36,.026,3.8,'#efbb48','trim');
   }
   for(let j=0;j<4;j++){
    const pos=back-dir*(27+4.8*j);
    slab(pos,2.42,t-26,3.94,1.51,2.36,'#dddcd1','trim');
    slab(pos,3.93,t-26,3.55,.27,2.2,steel,'trim');
    for(const s of [-1,1])slab(pos+s*1.34,2.41,t-26,.58,.52,2.48,ink,'fine');
   }
  }
  for(let k=-length/2+5;k<length/2;k+=9)
   slab(back-dir*17,2.4,v+k,.31,.02,5,white,'trim');
 }
 views.push(['국제선 주기장',...place(-445,6,547),91,angle-.88,.34]);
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
 for(const offset of [0,1.1]){
  slab(60+offset,2.41,-1380,.47,.03,21,'#ffd154');
  for(let j=-6;j<=6;j++)slab(57.8+offset,2.41,-1380+j*1.65,.47,.03,.93,'#ffd154','trim');
 }
 for(const side of [-1,1]){
  const t=-1380+side*15;
  for(const k of [-2,2])slab(60,2.18,t+k,.26,.62,.26,steel);
  slab(60,2.8,t,.63,1.83,6.24,ink);
  for(const d of [-1,1])sign(...place(60+d*.35,3.73,t),d>0?'16L':'E2',d>0?red:ink,angle+d*Math.PI/2,6,.28);
 }
 views.push(['활주로 대기선',...place(80,6,-1380),113,angle+.45,.54]);
 views.push(['공항 순찰로',...place(527,5,1082),89,angle+.94,.48]);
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
 // Both water and the stone embankments share a miter at each bend.
 const water=[],channels=new Map();
 const blocked=(x,z)=>reserved.has(key(Math.floor(x/6),Math.floor(z/6)));
 const distanceTo=([x,z],[[a,b],[c,d]])=>{
  const t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2||1)));
  return Math.hypot(x-a-(c-a)*t,z-b-(d-b)*t);
 };
 function indexSegment(index,a,b,margin,item){
  for(let i=Math.floor((Math.min(a[0],b[0])-margin)/100);i<=Math.floor((Math.max(a[0],b[0])+margin)/100);i++)
   for(let j=Math.floor((Math.min(a[1],b[1])-margin)/100);j<=Math.floor((Math.max(a[1],b[1])+margin)/100);j++){
    const cell=key(i,j);
    if(!index.has(cell))index.set(cell,[]);
    index.get(cell).push(item);
   }
 }
 const nearby=(index,x,z)=>index.get(key(Math.floor(x/100),Math.floor(z/100)))||[];
 function bankDistance(x,z){
  let best=Infinity;
  for(const span of nearby(channels,x,z))best=Math.min(best,distanceTo([x,z],span)-span[2]);
  return best;
 }
 // The main span crosses diagonally. Keep its cross-section level even
 // where the quay is closer to one end of the crossbeam than the other.
 const axis=[[1900,181],[2115,120]];
 const run=Math.hypot(215,61),sx=215/run,sz=-61/run;
 function bridgePoint(x,z){
  const along=(x-1900)*sx+(z-181)*sz;
  return [along,(x-1900)*sz-(z-181)*sx];
 }
 const height=(x,z)=>{
  const [u,v]=bridgePoint(x,z);
  const slope=Math.max(0,Math.min(1,(59-bankDistance(x,z))/46));
  const approach=Math.max(0,Math.min(1,(98-Math.abs(u-99))/50));
  const blend=Math.max(0,Math.min(1,(35-Math.abs(v))/13))*Math.max(0,Math.min(1,(112-Math.abs(u-99))/10));
  return 3.45*(slope+(approach-slope)*blend);
 };
 const rivers=new Map();
 for(const [name,points] of data.river){
  if(!name||points.length<2)continue;
  if(!rivers.has(name))rivers.set(name,[]);
  const lines=rivers.get(name);
  let line=points.slice();
  // Stitch adjacent OSM ways before computing the normals.
  for(let i=lines.length-1;i>=0;i--){
   const other=lines[i];
   if(String(other.at(-1))===String(line[0]))line=other.concat(line.slice(1));
   else if(String(line.at(-1))===String(other[0]))line=line.concat(other.slice(1));
   else continue;
   lines.splice(i,1);
  }
  lines.push(line);
 }
 for(const [name,lines] of rivers)for(const line of lines){
  const radius=name==='御笠川'?21:name==='吉塚新川'?6:name==='上牟田川'?7:12;
  // Keep the drainage canal outside the domestic forecourt. Terminate minor
  // streams at a masonry culvert instead of leaving a square end on the paving.
  if(name==='吉塚新川'){
   line.splice(0,2,point(630,-1290),point(635,-1360));
   // The canal runs beside the approach road, not down the bus lane.
   const bend=line.findIndex(([x,z])=>x===3459&&z===-1341);
   if(bend>=0)line.splice(bend,2,[3570,-1348],[3455,-1378]);
  }
  if(name==='宇美川')line.unshift([5420,-722]);
  const normal=([x,z],[a,b])=>{
   const len=Math.hypot(a-x,b-z)||1;
   return [(b-z)/len,(x-a)/len];
  };
  const profile=[[0,2.29],[.56,2.48],[1.14,3.48],[1.78,3.52],[3.8,3.21],[7,2.04]];
  const colors=['#60777a','#88918e','#d8d2bb','#c3b8a3','#799460'];
  const pairs=line.map(([x,z],i)=>{
   const [nx,nz]=normal(line[Math.max(0,i-1)],line[i||1]);
   const [mx,mz]=normal(line[Math.min(line.length-2,i)],line[i+1]||line[i]);
   const k=1/Math.max(.94,1+nx*mx+nz*mz);
   return (s,h)=>[x+s*k*(nx+mx),h,z+s*k*(nz+mz)];
  });
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],p=pairs[i-1],q=pairs[i];
   if([a,b].every(([x,z])=>x<1000)||Math.min(a[1],b[1])>2400||Math.max(a[1],b[1])< -1500)continue;
   const span=[a,b,radius,name];
   water.push(span);protect([a,b],radius+11);indexSegment(channels,a,b,radius+72,span);
   face([p(radius,2.29),p(-radius,2.29),q(-radius,2.29),q(radius,2.29)]);
   for(const side of [-1,1])for(let j=1;j<profile.length;j++){
    const [m,h]=profile[j-1],[n,y]=profile[j];
    const [x,,z]=p(side*(radius+m),h),[u,,v]=q(side*(radius+m),h);
    if(water.some(([c,d,r,other])=>other!==name&&distanceTo([(x+u)/2,(z+v)/2],[c,d])<r))continue;
    face([p(side*(radius+m),h),q(side*(radius+m),h),q(side*(radius+n),y),p(side*(radius+n),y)],colors[j-1]);
   }
  }
  if(['上牟田川','吉塚新川','御笠川放水路'].includes(name)){
   const [x,z]=name==='吉塚新川'?line[0]:line.at(-1),[u,v]=name==='吉塚新川'?line[1]:line.at(-2);
   const angle=Math.atan2(x-u,z-v);
   part(x,2,z,radius*2+5,2.6,2.6,'#888d88',angle);
   part(x-Math.sin(angle)*1.34,2.24,z-Math.cos(angle)*1.34,radius*1.85,1.75,.15,ink,angle);
   for(let k=-2;k<=2;k++)part(x+Math.cos(angle)*k*radius*.4,2.25,z-Math.sin(angle)*k*radius*.4,.48,1.93,3.05,steel,angle);
  }
 }
 // Main roads follow OSM ways, with the C expressway on a separate deck.
 for(const [name,line] of data.road){
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(!within(a)||!within(b)||insideAirport(...a)||insideAirport(...b)||len<.5||len>290)continue;
   if(name!=='C'){street([a,b],name==='3'?17:12);continue}
   roadPaths.push({points:[a,b],width:12,elevated:true});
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
 const boulevard=[[1102,227],[1290,227],[1500,223],[1720,208],...axis,[2275,71],[2457,5],[2642,8],[2758,-79]];
 street(boulevard,26,true);
 const paths=[boulevard,[[1102,-64],[1333,-64],[1630,-94],[1850,-142],[2110,-185],[2370,-296]],
 [[1102,610],[1380,610],[1600,594],[1870,532],[2120,460],[2450,368],[2670,313]],
 [[1102,757],[1470,757],[1760,688],[1970,654],[2150,600],[2310,541],[2490,480],[2740,445]],
 [[1102,-321],[1520,-321],[1830,-385],[2070,-484],[2330,-534]],
 [[1102,-447],[1410,-447],[1740,-510],[2130,-678]],
 [[1102,-672],[1370,-672],[1660,-805],[2110,-982]]];
 for(const path of paths.slice(1))street(path,15,true);
 const spine=along(boulevard,16.6);
 pavement(sample(spine,4),5.4,'east',36);
 for(let i=0;i<boulevard.length-1;i++){
  const [x,z]=spine[i];
  streetLamp(x,z,3.87+height(x,z));
  if(i>0&&bankDistance(x+19,z-9)>12)tree(x+19,z-9,8.5,2.15);
 }
 const cars=[...along(boulevard,5),...along(boulevard,-5).reverse()];
 traffic.push({points:cars,speed:13});
 for(let i=1;i<paths.length;i++){
  const a=paths[i];
  traffic.push({points:[...along(a,3.1),...along(a,-3.1).reverse()],speed:10+i*.8});
 }
 // The transit streets and the minor streets share the same terrain profile.
 // Split minor streets at the river promenade. Keep intersections off bridge decks.
 function localRoad(a,b,width){
  let start=null,prev=null;
  for(const p of sample([a,b],7)){
   const clear=within(p)&&!insideAirport(...p,16)&&bankDistance(...p)>28;
   if(!clear&&start){
    if(Math.hypot(start[0]-prev[0],start[1]-prev[1])>25)street([start,prev],width);
    start=null;
   }
   if(clear&&!start)start=p;
   prev=p;
  }
  if(start&&Math.hypot(start[0]-b[0],start[1]-b[1])>25)street([start,b],width);
 }
 for(let i=0;i<11;i++){
  const x=1240+i*142;
  const a=[[x-105,-1255],[x-68,-677],[x,-126],[x+44,411],[x+146,1280],[x+182,2250]];
  for(let j=1;j<a.length;j++)localRoad(a[j-1],a[j],9);
 }
 for(const z of [-1130,-951,923,1110,1293,1517,1685,1920,2133]){
  localRoad([1114,z],[1780,z],12);
  localRoad([1780,z],[3100,z-92],12);
 }
 // Access streets of the low-rise district east of the field.
 for(let u=725;u<2120;u+=167)localRoad(point(u,-1920),point(u,1600),9);
 for(let v=-1660;v<1520;v+=174)localRoad(point(654,v),point(2250,v),9);
 // Resolve all roads after the rivers. Every section uses the same height
 // function as the moving traffic and first-person walking camera.
 function sample(points,spacing){
  const result=[points[0]];
  for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[x,z]=points[i],len=Math.hypot(x-a,z-b);
   const n=Math.ceil(len/spacing);
   for(let k=1;k<=n;k++)result.push([a+(x-a)*k/n,b+(z-b)*k/n]);
  }
  return result;
 }
 const bridges=[],streets=new Map();
 for(const road of roadPaths){
  if(road.elevated)continue;
  const {points,width}=road;
  for(let i=1;i<points.length;i++)
   indexSegment(streets,points[i-1],points[i],width/2+5,[points[i-1],points[i],road]);
 }
 const junction=(x,z,road)=>nearby(streets,x,z).some(span=>
  span[2]!==road&&distanceTo([x,z],span)<span[2].width/2+2);
 function roadSection(road,a,b,overpass){
  const {width:w,major,points}=road;
  const [x,z]=a,[u,v]=b,len=Math.hypot(u-x,v-z);
  if(len<.05)return;
  const s=(u-x)/len,c=(v-z)/len,rot=Math.atan2(s,c);
  const broad=points===boulevard,edge=w/2+(broad?6.9:2.4);
  const loc=(t,side)=>[x+s*t+c*side,z+c*t-s*side];
  const rim=(side,t,y)=>{
   const [px,pz]=loc(t,side);
   return [px,y+(overpass?height(px,pz):0),pz];
  };
  function strip(left,right,y,color,base){
   const p=rim(left,0,y),q=rim(right,0,y),r=rim(right,len,y),t=rim(left,len,y);
   face([p,q,r,t],color);
   if(base===undefined)return;
   for(const [m,n] of [[p,t],[q,r]]){
    const low=([x,y,z])=>[x,bankDistance(x,z)<9?y-base:2,z];
    face([m,n,low(n),low(m)],'#81878a');
   }
  }
  const [mx,mz]=loc(len/2,0),lift=height(mx,mz);
  if(overpass){
   strip(-edge,edge,3.65,asphalt,1.02);
   for(const dir of [-1,1])strip(dir*w/2,dir*edge,3.84,'#c8c5b9',.24);
  }else{
   stripe(a,b,w+4.8,2,1.46,'#c9c4b8','city',1.4);
   stripe(a,b,w,3.46,.19,asphalt,'city',1.15);
  }
  if(major&&!junction(mx,mz,road)){
   if(overpass)strip(-.145,.145,3.69,'#e2bd75');
   else stripe(a,b,.29,3.66,.04,'#e0ba68','trim');
  }
  if(broad&&overpass){
   const [station]=bridgePoint(mx,mz);
   if(Math.abs(station-99)<95){
    for(const d of [-1,1]){
     strip(d*12.52,d*12.69,3.703,white);
     if(Math.floor(station/5)%3===0)strip(d*6.43,d*6.63,3.708,white);
    }
    if(lift>3.4)bridges.push([mx,mz,w]);
    return;
   }
  }
  if(lift<3.35)return;
  bridges.push([mx,mz,w]);
  // Outboard steel girders, expansion joints, stone abutments and railings.
  const bank=bankDistance(mx,mz);
  for(const dir of [-1,1]){
   const side=dir*(edge-.3),[px,pz]=loc(len/2,side);
   if(junction(px,pz,road))continue;
   const level=height(px,pz);
   if(level<3.1)continue;
   part(px,2.31+level,pz,.56,.73,len+.12,'#446267',rot);
   part(px,3.76+level,pz,.44,.38,len+.12,white,rot);
   for(const y of [4.48,5.04])part(px,y+level,pz,.15,.15,len+.1,ink,rot,'box','trim');
   for(let j=0;j<len;j+=2.7){
    const [rx,rz]=loc(j,side);
    part(rx,4.07+height(rx,rz),rz,.14,1.05,.16,steel,rot,'box','trim');
   }

  }
  if(bank>=7&&bank<11){
   part(mx,2,mz,w+3,4.14,1.55,'#a7a69b',rot);
   part(mx,7.12,mz,w,.04,.28,steel,rot,'box','trim');
  }
 }
 for(const road of roadPaths){
  const {points,width,major,elevated}=road;
  if(elevated)continue;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   const coarse=sample([a,b],28);
   if(!coarse.some(([x,z])=>bankDistance(x,z)<90))roadSection(road,a,b,false);
   else{
    // Only subdivide at the bank. Merge the flat approaches into one
    // segment each, even on long streets which cross several channels.
    const path=sample([a,b],5);
    let start=0;
    for(let j=1;j<path.length;j++){
     const [x,z]=path[j-1];
     if(bankDistance(x,z)>64+width/2+(points===boulevard?7:3))continue;
     if(j-1>start)roadSection(road,path[start],path[j-1],false);
     roadSection(road,path[j-1],path[j],true);
     start=j;
    }
    if(start<path.length-1)roadSection(road,path[start],b,false);
   }
   if(major)for(let t=7;t<length-3;t+=13){
    const x=a[0]+dx*t/length,z=a[1]+dz*t/length;
    if(junction(x,z,road))continue;
    for(const side of [-1,1]){
     const px=x+dz*side*width*.25/length,pz=z-dx*side*width*.25/length;
     if(!height(px,pz)&&width>13)fine(px,3.67,pz,.2,.04,4.6,white,Math.atan2(dx,dz));
    }
   }
  }
 }
 // Continuous girders, a soffit and two river piers below the main carriageway.
 const atBridge=(t,r)=>[1900+sx*(99+t)+sz*r,181+sz*(99+t)-sx*r];
 const yaw=Math.atan2(sx,sz);
 function beam(t,r,y,w,h,len,color,level='city'){
  const [x,z]=atBridge(t,r);
  part(x,y,z,w,h,len,color,yaw,'box',level);
 }
 beam(0,0,6.02,39.72,.38,96,'#758282');
 for(const side of [-1,1]){
  const r=side*19.52;
  beam(0,r,5.56,.56,1.03,96,'#42646a');
  beam(0,r,5.56,.94,.18,96,steel);
  beam(0,r,7.27,.58,.36,96,'#dad9cc');
  for(const y of [7.88,8.49])beam(0,r,y,.13,.14,96,ink);
  for(let t=-48;t<=48;t+=2){
   beam(t,r,7.63,.14,.94,.18,steel,'trim');
   if(t%4===0)beam(t,r,5.7,.68,.76,.19,steel,'trim');
  }
  for(const t of [-42,-14,14,42]){
   const [x,z]=atBridge(t,r-side*.72);
   streetLamp(x,z,7.32);
   beam(t,r-side*.72,7.31,.52,.58,.52,ink);
  }
  beam(side*46,0,2,38,4.04,3.4,'#9c9a91');
  beam(side*46,0,7.11,26,.04,.32,steel,'trim');
  beam(side*16,0,5.16,36,.86,2.5,'#a1a59f');
  for(const offset of [-12,0,12]){
   beam(side*16,offset,2,3.4,3.16,2.3,'#a5a9a3');
   beam(side*16,offset,2,4.2,.91,3,'#7c8784');
  }
 }
 const center=bridges.find(([x,z,w])=>w===26&&bankDistance(x,z)<-18);
 if(center)views.push(['미카사강',center[0],6,center[1],158,-.55,.39]);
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
 for(let x=1119;x<5390;x+=26)for(let z=-1378;z<2290;z+=26){
  const px=x+random()*3,pz=z+random()*3;
  if(insideAirport(px,pz,25)||blocked(px,pz)||[-13,0,13].some(dx=>[-13,0,13].some(dz=>blocked(px+dx,pz+dz))))continue;
  const limit=x>3650?4:7,w=13+random()*limit,d=12+random()*(limit+1);
  if(px>5386||pz>2286||pz< -1386)continue;
  if(random()<(x>2500?.085:.045)){
   if(random()<.59)tree(px,pz,8+random()*5,2.03);
   continue;
  }
  const tall=x<1800&&Math.abs(z)<835;
  const h=(tall?11:5)+Math.floor(random()**1.9*(tall?11:4))*3.42;
  const tint=['#cdc3b8','#f8eee1','#b1b2ae','#cfb49b','#ccb6ae','#aaa299'][Math.floor(random()*6)];
  const turn=x>3650&&local(px,pz)[0]>620?angle:Math.sin(z*.002)*.06+(x<2130?-.09:.12);
  part(px,2,pz,w,h,d,tint,turn,'box','homes');
  window.detailFukuokaBuilding?.({part,x:px,z:pz,w,d,h,turn,style:window.fukuokaNeighborhood('airport',px,pz)});
  if(h<10&&random()<.59)part(px,h+2,pz,w+.52,3.4,d+.52,random()<.7?'#5c6a71':'#ae6944',turn,'gable');
  else{
   part(px,2+h,pz,w+.32,.62,d+.32,random()<.66?'#aab3b1':'#887d72',turn);
   part(px-w*.13,h+2.62,pz,w*.31,2.18,d*.28,white,turn,'box','trim');
  }
 }
 views.push(['하카타역 동쪽',1320,11,225,241,-.48,.49]);
 return {views,planes,traffic,stops,frontageSites,surfaces,height,bridges};
};

// Local axes: +Z forward, +Y up. Dimensions in metres for a narrow-body jet.
// Build once for all stands and both moving aircraft. Keep trim out of distant views.
window.fukuokaJet=function(detail){
 const shell=[],paint=[],gear=[],cabin=[];
 const white='#f4f6f5',aluminum='#b3bec4',dark='#30414d',glass='#173448',rubber='#222932';
 function quad(group,color,a,b,c,d){
  group.push([color,a,b,c],[color,a,c,d]);
 }
 // Join matching contour stations, leaving hard edges at control surfaces.
 function loft(group,color,loops,cap=true){
  for(let i=1;i<loops.length;i++){
   const a=loops[i-1],b=loops[i];
   for(let j=0;j<a.length;j++){
    const k=(j+1)%a.length;
    quad(group,color,a[j],a[k],b[k],b[j]);
   }
  }
  if(cap)for(const end of [loops[0],loops.at(-1)])
   for(let j=2;j<end.length;j++)group.push([color,end[0],end[j-1],end[j]]);
 }
 function ring(n,point){
  return Array.from({length:n},(_,k)=>{
   const t=k*2*Math.PI/n;
   return point(Math.cos(t),Math.sin(t));
  });
 }
 // A constant cabin radius keeps the windows flush. The belly rises aft.
 const body=[[-19.1,4.28,.26,.26],[-18.2,4.26,.51,.49],[-15,4.02,1.12,1.09],
  [-12,3.63,1.69,1.65],[-9,3.4,1.98,2.04],[12.5,3.4,1.98,2.04],
  [14.2,3.36,1.93,1.98],[15.2,3.31,1.86,1.84],[16.3,3.18,1.65,1.58],
  [17.16,2.99,1.37,1.26],[18.02,2.88,.95,.86],[18.55,2.86,.52,.51],[18.79,2.86,.045,.05]];
 loft(shell,white,body.map(([z,y,rx,ry])=>ring(detail?32:12,(c,s)=>[c*rx,y+s*ry,z])));
 function skin(z,y,side,offset=.045){
  const i=body.findIndex(p=>p[0]>=z),a=body[i-1],b=body[i],t=(z-a[0])/(b[0]-a[0]);
  const at=k=>a[k]+(b[k]-a[k])*t;
  return [side*(offset+at(2)*Math.sqrt(Math.max(0,1-((y-at(1))/at(3))**2))),y,z];
 }
 function panel(group,color,side,z0,z1,y0,y1,offset){
  const n=Math.ceil((y1-y0)/.36);
  for(let i=0;i<n;i++){
   const a=y0+(y1-y0)*i/n,b=y0+(y1-y0)*(i+1)/n;
   quad(group,color,skin(z0,a,side,offset),skin(z1,a,side,offset),
    skin(z1,b,side,offset),skin(z0,b,side,offset));
  }
 }
 const tail=[[4.73,-18.3,-9.1,.39],[6,-18.66,-11.65,.31],[10.9,-19.1,-15.81,.16],[11.51,-19.04,-16.48,.1]];
 loft(paint,white,tail.map(([y,back,front,w])=>[[-w,y,back],[w,y,back],[w,y,front],[-w,y,front]]));
 for(const side of [-1,1]){
  // Swept wings, dihedral, tapered tips and blended winglets.
  const chord=([x,y,back,front,h])=>[[back,y],[front-.26*(front-back),y+h],[front,y+.04],[front-.2*(front-back),y-h*.57]].map(([z,v])=>[side*x,v,z]);
  loft(shell,'#d4dcdf',[[1.4,2.71,-4.6,3.83,.56],[5.4,2.96,-4.24,2.21,.4],
   [15.9,3.98,-7.28,-5.44,.15],[17.1,4.19,-7.82,-6.53,.11]].map(chord));
  loft(paint,white,[[17,4.14,-7.82,-6.46,.14],[17.49,4.61,-8.05,-6.92,.13],[17.92,6.27,-8.82,-8.22,.09]].map(chord));
  loft(shell,'#d2dadd',[[.15,4.32,-17.38,-12.63,.26],[6.6,5.06,-19.25,-17.66,.1]].map(chord));
  quad(shell,white,[side*.29,6.98,-17.25],[side*.29,6.98,-16.23],[side*.15,10.8,-17.4],[side*.15,10.8,-18.21]);
  const engine=(group,color,stations)=>loft(group,color,stations.map(([z,r])=>
   ring(detail?20:9,(c,s)=>[side*5.72+c*r,1.92+s*r,z])),false);
  engine(paint,white,[[-.13,.97],[.54,1.17],[2.89,1.24],[3.63,1.17]]);
  engine(shell,aluminum,[[3.63,1.17],[3.78,1.11],[3.81,.96],[3.57,.89]]);
  engine(shell,dark,[[3.57,.89],[3.51,.01]]);
  engine(shell,'#697780',[[-1.02,.62],[-.1,.95]]);
  engine(shell,dark,[[-1.04,.01],[-1.02,.62]]);
  loft(shell,aluminum,[[2.37,-1.51,3.18],[3.21,-1.79,1.8]].map(([y,a,b])=>
   [[-.21,a],[.21,a],[.21,b],[-.21,b]].map(([x,z])=>[side*5.72+x,y,z])));
  // Windshield stations wrap around the nose with a narrow centre mullion.
  for(const [z0,z1] of [[15.04,15.63],[15.72,16.29],[16.37,16.86]]){
   const h=z=>4.53-.25*(z-15);
   quad(shell,glass,skin(z0,h(z0)-.54,side),skin(z1,h(z1)-.54,side),
    skin(z1,h(z1)+.04,side),skin(z0,h(z0)+.04,side));
  }
  const windshield=(y,f)=>{
   const x=skin(16.86,y,side,0)[0]*f;
   let lo=16.86,hi=18.78;
   for(let i=0;i<13;i++){
    const z=(lo+hi)*.5;
    if(Math.abs(skin(z,y,side,0)[0])>Math.abs(x))lo=z;else hi=z;
   }
   return [x,y,hi+.079];
  };
  for(let k=0;k<12;k++){
   const f=.045+k*.079,g=f+(k===8?.047:.079);
   const corner=(v,top)=>windshield((top?4.14:3.58)-v*.09,v);
   quad(shell,glass,corner(f,0),corner(g,0),corner(g,1),corner(f,1));
  }
  if(detail){
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const blade=(t,r)=>[side*5.72+Math.cos(t)*r,1.92+Math.sin(t)*r,3.59];
    quad(shell,'#586570',blade(a,.18),blade(a+.21,.18),blade(a+.52,.87),blade(a+.34,.87));
   }
   engine(shell,aluminum,[[3.6,.19],[3.78,.05]]);
   for(let z=-12;z<13;z++)panel(paint,white,side,z,z+1,2.71,2.96,.03);
   for(const door of [-11.6,-2,1.18,13.3]){
    panel(shell,'#84949c',side,door-.49,door+.49,2.64,4.55,.04);
    panel(shell,white,side,door-.44,door+.44,2.7,4.49,.055);
    panel(shell,glass,side,door-.13,door+.13,3.7,4.04,.08);
   }
   for(let k=0;k<35;k++){
    const z=-10.45+.66*k;
    if(Math.abs(z+2)<.78||Math.abs(z-1.18)<.78)continue;
    const win=ring(8,(c,s)=>skin(z+c*.162,3.86+s*.226,side,.03));
    for(let j=0;j<8;j++)cabin.push([white,skin(z,3.86,side,.03),win[j],win[(j+1)%8]]);
   }
   for(const [a,b] of [[5.5,9],[9.1,12.65],[12.75,15.62]]){
    const flap=(x,f)=>[side*x,3.12+.086*(x-5.4),-4.24-.29*(x-5.4)+f];
    quad(shell,'#829298',flap(a,.47),flap(a,.56),flap(b,.56),flap(b,.47));
   }
  }
 }
 for(const x of [-3.55,0,3.55]){
  const z=x?-1.68:12.61,r=x?.57:.39;
  loft(gear,aluminum,[r,x?2.9:1.71].map(y=>ring(8,(c,s)=>[x+.12*c,y,z+.12*s])));
  for(const side of [-1,1]){
   const axle=(offset,radius)=>ring(12,(c,s)=>[x+side*offset,r+c*radius,z+s*radius]);
   loft(gear,rubber,[axle(.09,r),axle(.43,r)]);
   if(detail)loft(gear,aluminum,[axle(.432,r*.51),axle(.46,r*.51)]);
  }
 }
 return {shell,paint,gear,cabin};
};
