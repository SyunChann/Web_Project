// Coordinates and signal phases shared by the model and the moving vehicles.
// X increases eastward, Z southward. Cars keep left.
window.fukuokaTraffic={
 // Use a single local frame for the pier, its gangway and the final approach.
 landing(naka){
  const z=175,x=naka(z)+39.6,slope=(naka(z+1)-naka(z-1))/2;
  const yaw=Math.atan(slope),c=Math.cos(yaw),s=Math.sin(yaw);
  const half=3.3,beam=3.2,clearance=1.14;
  const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
  const bank=(49.5-39.6)*c;
  const berth=x-(half+beam+clearance)/c;
  function course(at){
   const d=at-z,t=Math.min(1,Math.max(0,(Math.abs(d)-31)/69));
   const weight=t*t*(3-2*t);
   return (berth+d*slope)*(1-weight)+naka(at)*weight;
  }
  return {x,z,yaw,point,half,beam,bank,course,top:3.78};
 },
 stationX:697,platformX:739,laneX:754,halfWidth:5,exitLine:718,
 bays:[{z:292,inlet:261,outlet:327,bus:true},{z:466,inlet:431,outlet:501,bus:false}],
 rails:{first:913,spacing:16,count:7,platformOffset:8,local:2,express:4,center:408,top:12.4},
 lights(seconds){
  const t=seconds%32;
  // 0 green, 1 amber, 2 red. Keep clearance time after turning and crossing.
  return {
   ew:t<13?0:t<15?1:2,
   ns:t<17?2:t<29?0:t<31?1:2,
   exit:t<2?2:t<9?0:t<11?1:2,
   walk:t<21,
   crossing:t<23?2:t<29?0:t<31?1:2
  };
 },
 crossing(city){return city?{x:this.stationX,z:368}:{x:-645,z:15}},
 entrances(x,side,from,to){
  if(x!==this.stationX||side!==1)return [];
  return this.bays.flatMap(b=>[b.inlet,b.outlet]).filter(z=>z>from&&z<to);
 },
 segments(start,end,breaks){
  const sections=[];
  let a=start;
  for(const [lo,hi] of breaks.sort((a,b)=>a[0]-b[0])){
   if(a<lo)sections.push([a,Math.min(lo,end)]);
   a=Math.max(a,hi);
  }
  if(a<end)sections.push([a,end]);
  return sections.filter(([a,b])=>b>a);
 }
};

// Section heights are shared by the bridge meshes, traffic, cycling and footpaths.
window.buildFukuokaRoads=function({city,streets,roads,naka,hakata,part,trail,crossX,crossZ}){
 const network=window.fukuokaTraffic;
 const paint='#f8f4e4',pavement='#d8d3c6',steel='#39686d',asphalt='#60696c';
 const edge=z=>z===105?18:city?13:11.5;
 const spans=[];
 for(const z of streets){
  if(city){
   spans.push({z,x:naka(z),half:65,rise:5.25});
   if(z<475)spans.push({z,x:hakata(z),half:31,rise:2.55});
  }else spans.push({z,x:-27,half:43,rise:3.5});
 }
 function height(x,z){
  for(const b of spans){
   if(Math.abs(z-b.z)>edge(b.z)+5)continue;
   const t=Math.abs(x-b.x)/b.half;
   if(t<=1)return b.rise*(1-t*t);
  }
  return 0;
 }
 function beam(x1,y1,x2,y2,z,w,h,color,group='city'){
  const run=x2-x1,dy=y2-y1;
  part((x1+x2)/2,(y1+y2-h)/2,z,Math.hypot(run,dy)+.018,h,w,color,0,'box',group,Math.atan2(dy,run));
 }
 const cycleLine=city?-64:105;
 const bikeStart=city?-790:-615,bikeEnd=city?307:46;
 const bikeZ=cycleLine-(city?11:14.2);
 function deck(z,left,right){
  const radius=edge(z),span=spans.filter(b=>b.z===z);
  const cuts=[left,right];
  for(const b of span)for(let j=-8;j<=8;j++){
   const u=b.x+j*b.half/8;
   if(left<u&&u<right)cuts.push(u);
  }
  if(z===cycleLine)for(const v of [bikeStart,bikeEnd])if(v>left&&v<right)cuts.push(v);
  cuts.sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i],m=(a+b)/2,ha=height(a,z),hb=height(b,z);
   const bridge=height(m,z)>.001;
   const strip=(offset,w,top,h,c,level)=>beam(a,top+ha-h/2,b,top+hb-h/2,z+offset,w,h,c,level);
   strip(0,2*radius+9,3.57,bridge?.96:1.62,bridge?'#a59e91':'#bdb6a8');
   strip(0,2*radius,3.65,.1,asphalt);
   for(const side of [-1,1]){
    strip((radius+2.25)*side,4.5,3.86,.32,pavement);
    strip((radius+.16)*side,.32,3.96,.44,'#a7a595','trim');
    strip((radius+2.45)*side,.49,3.9,.05,'#d5b76d','fine');
   }
   if(z===cycleLine&&m>bikeStart&&m<bikeEnd)strip(bikeZ-z,3.1,3.71,.07,'#609d93');
   if(!bridge)continue;
   for(const side of [-1,1]){
    const offset=side*(radius+4.37);
    strip(offset,.42,3.38,1.24,steel);
    strip(offset,.54,2.34,.18,'#87a9a8','trim');
    strip(offset,.49,4.14,.38,'#c3b9a7');
    strip(offset,.18,5.41,.17,steel);
    strip(offset,.11,4.86,.12,steel,'trim');
    for(let k=0;k<5;k++){
     const t=k/5;
     part(a+t*(b-a),4+ha+t*(hb-ha),z+offset,k?.1:.32,1.43,k?.11:.32,steel,0,'box',k?'fine':'trim');
    }
   }
  }
  function mark(a,b,offset,width,tint){
   beam(a,3.691+height(a,z),b,3.691+height(b,z),z+offset,width,.045,tint,'trim');
  }
  for(let x=left+11;x<right-11;x+=8){
   mark(x,Math.min(x+8,right-11),0,.29,'#f1be62');
   for(const s of [-1,1])mark(x,Math.min(x+4,right-11),s*radius*.48,.21,paint);
   if(z===cycleLine&&x>bikeStart&&x<bikeEnd-3){
    beam(x,3.765+height(x,z),x+2.25,3.765+height(x+2.25,z),bikeZ,.12,.046,paint,'fine');
   }
  }
 }
 for(const z of streets){
  const ends=[-1111,...roads,1111];
  for(let i=1;i<ends.length;i++)deck(z,ends[i-1]+11,ends[i]-11);
 }
 for(const x of roads){
  const ends=[city?-830:-333,...streets,830];
  for(let i=1;i<ends.length;i++){
   const from=ends[i-1]+(i===1?0:edge(ends[i-1])),to=ends[i]-(i===ends.length-1?0:edge(ends[i]));
   if(to<=from)continue;
   const mid=(from+to)/2,len=to-from;
   part(x,1.95,mid,22,1.7,len,asphalt);
   if(len>9)for(const s of [-1,1]){
    const cuts=network.entrances(x,s,from,to).map(z=>[z-network.halfWidth,z+network.halfWidth]);
    if(x===crossX&&crossZ>from&&crossZ<to)cuts.push([crossZ-3.3,crossZ+3.3]);
    for(const [a,b] of network.segments(from+4.5,to-4.5,cuts)){
     const center=(a+b)/2;
     part(x+13.25*s,1.95,center,4.5,1.91,b-a,pavement);
     part(x+13.45*s,3.86,center,.52,.06,b-a,'#d6b960',0,'box','fine');
     part(x+11.2*s,3.86,center,.4,.12,b-a,'#aaa89e',0,'box','fine');
    }
    if(x===crossX&&crossZ>from&&crossZ<to)
     part(x+13.25*s,1.95,crossZ,4.5,1.72,6.6,pavement);
   }
   if(len<=22)continue;
   // Break the paint before each stop line, including the mid-block crossing.
   const start=from+11,end=to-11;
   const cuts=[];
   if(x===crossX&&crossZ>start&&crossZ<end)cuts.push([crossZ-8,crossZ+8]);
   if(city&&x===network.stationX)for(const b of network.bays){
    if(b.bus&&b.inlet>start&&b.inlet<end)cuts.push([b.inlet-6,b.inlet+6]);
    for(const z of b.bus?[b.outlet]:[b.inlet,b.outlet]){
     if(z<=start||z>=end)continue;
     cuts.push([z-12,z+12]);
     for(const dir of [-1,1])
      part(x+dir*5.45,3.71,z-dir*10,10.5,.05,.65,paint,0,'box','trim');
    }
   }
   const ranges=network.segments(start,end,cuts);
   for(const [a,b] of ranges){
    if(b<=a)continue;
    part(x,3.67,(a+b)/2,.3,.042,b-a,'#edbb64',0,'box','trim');
    for(let k=a+2;k<=b-2;k+=8)for(const s of [-1,1])part(x+s*5.4,3.67,k,.22,.042,4,paint,0,'box','trim');
   }
  }
  for(const z of streets){
   const radius=edge(z);
   part(x,1.95,z,22,1.7,radius*2,asphalt);
   // Four approaches. The stop stripe is on the incoming half of each left-hand lane.
   for(const s of [-1,1]){
    for(let k=-6;k<=6;k++)part(x+k*1.56,3.71,z+s*(radius+3.4),.94,.05,4.6,paint,0,'box','trim');
    for(let k=-Math.floor(radius/1.66);k<=Math.floor(radius/1.66);k++)
     part(x+s*14.4,3.73,z+k*1.56,4.6,.05,.94,paint,0,'box','trim');
    part(x-s*5.45,3.71,z+s*(radius+8),10.5,.06,.65,paint,0,'box','trim');
    part(x+s*19,3.73,z+s*radius/2,.65,.06,radius-.45,paint,0,'box','trim');
    for(const d of [-1,1])part(x+s*13.22,3.87,z+d*(radius+2.35),1.35,.07,1.28,'#e5b84c',0,'box','fine');
   }
  }
 }
 for(const {x,z,half} of spans){
  const side=edge(z)+4.35;
  for(const k of [-1,1])for(let j=-2;j<=2;j++){
   const p=x+j*half*.38,y=height(p,z)+3.86;
   part(p,y,z+k*side,.21,5.5,.21,steel,0,'box','trim');
   part(p,y+5.4,z+k*side,.62,.88,.62,'#ffe5aa',0,'box','lights');
   part(p,y+6.26,z+k*side,.92,.24,.92,steel,0,'box','trim');
  }
  for(const s of [-1,1]){
   const pier=x+s*half*.57,top=height(pier,z)+2.19;
   part(pier,.1,z,3.8,top-.1,side*1.92,'#999a92');
   part(pier,top-.72,z,5.4,.76,side*2,'#c3bcae');
   part(pier,city?2.53:.62,z,5,.21,side*2+.6,'#789796');
   const end=x+s*half;
   part(end,1.88,z,4,1.59,side*2,'#b6af9f');
   for(const k of [-1,1]){
    part(end,3.86,z+k*side,1.6,2.13,1.19,'#656862');
    part(end,5.99,z+k*side,1.7,.21,1.32,'#ded6c3');
   }
  }
 }
 // Parallel arch ribs, with short braces down to the deck on the principal crossing.
 const main=spans.find(b=>b.z===cycleLine);
 for(const s of [-1,1]){
  const z=cycleLine+s*(edge(cycleLine)+.4),half=main.half*.77;
  let prev;
  for(let j=0;j<=24;j++){
   const t=j/12-1,x=main.x+t*half,y=height(x,z)+3.94;
   const top=y+half*.24*(1-t*t);
   if(prev)beam(prev.x,prev.top,x,top,z,.86,.78,'#438581');
   if(j%2===1)part(x,y,z,.18,top-y,.22,'#7caca6');
   prev={x,top};
  }
 }
 trail([[bikeStart,bikeZ],[bikeEnd,bikeZ]],3.73,0,14,undefined,true);
 const route=trail([[main.x-main.half,cycleLine+edge(cycleLine)+1.64],[main.x+main.half,cycleLine+edge(cycleLine)+1.64]],3.89,0,10);
 route.bridge=true;
 return {height,main};
};
