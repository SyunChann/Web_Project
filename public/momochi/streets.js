// Close-range street furniture and local landmarks share the district instance batches.
window.addFukuokaStreets=function({city,roads,streets,naka,height,part,fine,glow,rect,trail,sign,bench,tree}){
 const white='#faf5e6',ink='#344650',chrome='#c1cdca',amber='#e8bc54';
 const stripe=(a,b,width,y,color,group='fine',overlap=0)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1];
  part(a[0]+dx/2,y,a[1]+dz/2,width,.065,Math.hypot(dx,dz)+overlap,color,Math.atan2(dx,dz),'box',group);
 };
 function rail(x,z,length){
  for(let i=0;i<=length;i+=4)fine(x+i,3.4,z,.16,1.1,.16,ink);
  for(const h of [3.94,4.46])fine(x+length/2,h,z,length,.1,.13,chrome);
 }
 for(const z of streets){
  const edge=z===105?18:city?13:11.5;
  for(let i=1;i<roads.length;i++){
   const l=roads[i-1]+17,r=roads[i]-17;
   if(city&&l>710)continue;
   for(const s of [-1,1]){
    const a=z+s*(edge+2.44);
    for(const x of [l,r]){
     fine(x,3.9,a,1.18,.08,1.4,amber);
     for(let k=0;k<3;k++)fine(x+(x===l?1:-1)*(3+k*2),3.92,z+s*(edge+.9),.24,1,.24,ink);
    }
   }
   if(r-l>90&&!height(l+22,z))rail(l+11,z-edge-.85,24);
   const poleZ=z-edge-3.93;
   for(let x=l+7;x<r-7;x+=40){
    if(height(x,z))continue;
    fine(x,3.86,poleZ,.36,11,.36,'#766f63');
    fine(x,13.2,poleZ,.25,.3,2.8,ink);
    fine(x+.34,11.3,poleZ,.85,1,.83,chrome);
    if(x+40<r-7&&!height(x+40,z))for(const side of [-1,1])for(let k=0;k<4;k++){
     const y=13.36-.64*Math.sin(k*Math.PI/4),dy=.64*(Math.sin(k*Math.PI/4)-Math.sin((k+1)*Math.PI/4));
     fine(x+5+10*k,y+dy*.5,poleZ+side*.88,10.06,.075,.075,ink);
    }
   }
   fine(l+2,3.38,poleZ,.21,3.4,.21,'#db7441');
   part(l+2,6.22,poleZ,1.08,1.08,.21,'#f68942',0,'leaf','fine');
   fine(l+2,6.4,poleZ+.12,.74,.74,.06,'#a5c6cc');
   fine(l+10,3.4,poleZ,.92,1.22,.9,'#46736b');
   fine(l+10,4.3,poleZ+.45,.68,.21,.03,ink);
  }
 }
 // Link the shops, bicycle racks and transit entrances to the wider pavement.
 const left=city?-778:-614,front=city?5:62;
 for(let i=0;i<9;i++){
  const x=left+1.45*i,y=city?2:3;
  fine(x,y,front,.14,1.05,1.8,chrome);
  for(const s of [-1,1])part(x+.38,y+.38,front+s*.65,.16,.84,.84,'#374248',0,'leaf','fine');
  fine(x+.38,y+.74,front,.14,.28,1.5,i%2?amber:'#577b9f');
  fine(x+.38,y+1.05,front+.66,.8,.14,.11,ink);
 }
 const px=city?-705:-766,pz=city?-33:39;
 rect(px,pz,40,18,'#8b9290',2,.17);
 for(let i=-4;i<=4;i++){
  const x=px+i*4;
  fine(x,2.2,pz,.16,.05,7,white);
  if(i===4||i===2||i===-2)continue;
  fine(x+2,2.23,pz,2.5,1.2,5.2,i%2?white:'#45728e');
  fine(x+2,3.43,pz,2.15,.84,3,ink);
  fine(x+2,4.28,pz,2.21,.14,3,white);
 }
 fine(px+19,2,pz+7,.3,6,.3,ink);
 sign(px+19,7.2,pz+7,'P  24H','#245798',0,6);
 if(city){
  // Shopping arcade, underground entrances and the Hakata station display.
  for(let x=-772;x<=-651;x+=11){
   for(const z of [-5,2])fine(x,2.17,z,.21,5.52,.21,'#496373');
   fine(x,7.72,-1.5,.4,.26,8,chrome);
   glow(x,7.42,-1.5,.19,.12,7,'#fff6c9');
   fine(x,7.66,-1.5,10.9,.13,7.4,'#b5d8d8');
  }
  for(const x of [-758,-711,-664])trail([[x,-2],[x,-9],[x,-14]],2.33,2.6,1);
  for(const x of [-751,-672]){
   fine(x,2,-95,16,1.25,6,ink);
   for(let j=0;j<7;j++)fine(x+6-j*.8,3.26+j*.23,-95,1,.27,4.75,chrome);
   for(const s of [-1,1])fine(x,3,-95+s*2.87,16,2.75,.24,ink);
   fine(x,6,-95,16,.45,6.5,'#769292');
   sign(x,6,-91.61,'TENJIN   ↓','#216b71',0,13);
  }
  part(796,26,338,1.2,16,49,ink);
  sign(795.29,34,338,'JR   HAKATA','#154771',-Math.PI/2,47);
  // Lanterns and a stepped festival float beside the shrine approach.
  const x=214,z=-107;
  for(let i=0;i<5;i++){
   const w=11-1.55*i;
   part(x,2.33+i*3,z,w,2.44,w,i%2?'#903724':'#ba4b34');
   part(x,4.77+i*3,z,w+1,.54,w+1,'#cda54f');
   for(let j=-2;j<=2;j++)glow(x+j*w*.2,3.15+i*3,z+w/2,.78,1.44,.83,j%2?'#f6d48b':'#ff6342');
  }
  for(const s of [-1,1])for(let k=0;k<6;k++)part(x+s*(1+k*.92),16-k*1.5,z,1.7,2.4,2.3,k%2?white:'#4c9583',0,'leaf');
  sign(x,7,z+5.84,'山笠','#74231b',0,7);
  // Gangway from the promenade to the raised boarding deck.
  const dock=window.fukuokaTraffic.landing(naka);
  const {point,half,bank,top,yaw}=dock;
  const timber='#996741',steel='#304c52',edge='#dfba88';
  function plank(u,y,v,w,h,d,c,group='fine'){
   const [x,z]=point(u,v);
   part(x,y,z,w,h,d,c,yaw,'box',group);
  }
  plank(0,top-.57,0,2*half,.47,29,timber,'city');
  for(let j=0;j<40;j++)plank(0,top-.1,-14.14+j*.725,half*2,.1,.698,j%3?'#c99160':'#ce9e71');
  for(const side of [-1,1]){
   const u=side*(half-.21);
   plank(u,top-.54,0,.45,.63,29.13,edge,'city');
   for(const v of [-13,-7,0,7,13]){
    plank(u,1.82,v,.52,top-1.55,.55,steel,'city');
    plank(u,top+.27,v,.59,.14,.62,edge);
    if(side<0)plank(-half-.16,2.63,v,.32,.98,.76,'#253944');
   }
   const end=side*14.18;
   for(let i=-3;i<=3;i++)plank(i,top,end,.1,1.24,.12,steel);
   for(const y of [.57,1.18])plank(0,top+y,end,6.2,.09,.1,steel);
   // Handrails stop at the stair opening and the boarding gate.
   for(const k of [-1,1]){
    for(let i=0;i<=6;i++)plank(u,top,k*(2.2+i*2),.12,1.27,.13,steel);
    for(const y of [.57,1.18])plank(u,top+y,k*8.2,.12,.1,12,steel);
   }
  }
  const tread=(bank+.65-half)/6;
  for(let i=0;i<6;i++){
   const u=half+(i+.5)*tread,y=top-(top-2.76)*(i+1)/6;
   plank(u,2.32,0,tread+.01,y-2.32,4.16,timber,'city');
   plank(u,y,-.01,tread,.05,4.1,edge);
   for(const side of [-1,1]){
    plank(u,y,side*2,.12,1.17,.12,steel);
    plank(u,y+1.17,side*2,tread+.05,.11,.14,steel);
   }
  }
  for(const v of [-10,10]){
   plank(half-.21,top,v,.19,3.52,.19,steel);
   plank(half-.21,top+3.5,v,.63,.78,.62,'#ffe4a4','lights');
   plank(half-.21,top+4.26,v,.81,.16,.8,steel);
  }
  for(const v of [3.7,9.3])plank(half-.28,top,v,.17,3.27,.17,steel);
  plank(half-.28,top+2,6.5,.25,1.61,6.26,'#295870');
  const [sx,sz]=point(half-.47,6.5);
  sign(sx,top+2.8,sz,'RIVER CRUISE','#295870',yaw-Math.PI/2,5.96);
  trail([point(0,-11.8),point(0,11.8)],top+.04,0,3);
  const rail=window.fukuokaTraffic.rails;
  for(const i of [0,rail.local,rail.express]){
   const x=rail.first+i*rail.spacing+rail.platformOffset;
   trail([[x,220],[x,589]],15.04,0,17);
  }
 }else{
  // Chapel steps, flower boxes and glazed windows at Marizon.
  for(let k=-3;k<=3;k++){
   fine(-484+k*4,9,-523.85,2.36,14,.52,'#62a3b8');
   glow(-484+k*4,21,-523.49,.41,2,.26,'#ffe4b4');
  }
  fine(-484,7,-523.16,5.32,8,.42,'#7b543c');
  fine(-484,57,-541,8,.86,.84,white);
  for(let j=0;j<4;j++)rect(-484,-518+j,11+j,.99,'#e2dad1',6,1.31-j*.3);
  trail([[-489,-479],[-489,-449],[-479,-431],[-479,-383]],5.15,4,10,'#d7be9a');
  for(let j=-8;j<=8;j++){
   const x=289+j*26;
   tree(x,-407,8,2.41);
   if(j%2)bench(x,-412,3.23);
  }
  trail([[50,-434],[286,-434],[564,-434]],2.58,5,41);
 }
 // The Hakata forecourt is pedestrian-only between the two terminal loops.
 if(city)return;
 const lane=[[324,72],[355,66],[419,61],[576,61],[646,72],[706,72]];
 for(let i=1;i<lane.length;i++){
  stripe(lane[i-1],lane[i],8,2.15,'#777e7e','city',2.5);
  stripe(lane[i-1],lane[i],.25,2.23,white);
 }

};
