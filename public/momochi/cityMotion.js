// Schedule each cohort once. Its members approach along the sidewalk before green,
// cross in separate lanes, and leave along the opposite sidewalk after the signal.
window.createFukuokaCrossing=function(seed){
 function sample(n){
  let x=(seed+Math.imul(n,0x9e3779b9))|0;
  x=Math.imul(x^(x>>>16),0x7feb352d);
  x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)/4294967296;
 }
 const groups=new Map();
 function cohort(cycle){
  if(groups.has(cycle))return groups.get(cycle);
  const n=4+Math.floor(sample(cycle*100)*8),riders=[];
  for(let i=0;i<n;i++){
   const k=cycle*100+i*7+1,dir=(i%2?-1:1)*(sample(cycle*100+90)<.5?-1:1);
   const row=Math.floor(i/6),lane=dir*(.44+.94*(Math.floor(i/2)%3)+.12*sample(k));
   const start=row*2+sample(k+1)*1.25;
   riders.push({id:Math.floor(sample(k+2)*65535),dir,lane,start,
    duration:13.1+sample(k+3)*2.8,offset:row*.9,approach:6+sample(k+4)*3,
    phase:sample(k+5)*6.28,bag:sample(k+6)<.21});
  }
  groups.set(cycle,riders);
  for(const key of groups.keys())if(Math.abs(key-cycle)>1)groups.delete(key);
  return riders;
 }
 return (time,draw)=>{
  const current=Math.floor(time/32);
  for(let cycle=current;cycle<=current+1;cycle++){
   const t=time-cycle*32;
   if(t< -10)continue;
   for(const p of cohort(cycle)){
    const {dir,start,duration,lane,offset}=p,u=(t-start)/duration;
    if(t< -p.approach||t>start+duration+9)continue;
    const wait=u<0&&t> -1;
    let x=dir*(Math.min(1,Math.max(0,u))*26-13);
    let z=lane;
    if(u<0){x-=dir*offset;z+=Math.sign(lane)*Math.max(0,-1-t)*1.55}
    if(u>1)z+=Math.sign(lane)*(t-start-duration)*1.65;
    const yaw=wait||u>=0&&u<=1?dir*Math.PI/2:(u<0?lane>0:lane<0)?Math.PI:0;
    draw(p,x,z,yaw,wait?0:.43*Math.sin(t*6.7+p.phase));
   }
  }
 };
};

// Rider faces local +Z. Frame and pedals lie between the legs, away from the wheels.
window.drawFukuokaBicycle=function(piece,prop,time,id){
 const phase=time*6.4+id,frame=['#34566b','#c25537','#2a8175'][id%3],dark='#242f33';
 function rod(side,y,z,h,v,r,tint){
  prop(side,(y+h)/2,(z+v)/2,r,Math.hypot(h-y,v-z),r,tint,Math.atan2(v-z,h-y));
 }
 for(const [y,z,h,v] of [[.36,-.66,.39,0],[.36,-.66,.93,-.18],[.39,0,.97,-.18],
   [.39,0,.86,.46],[.83,-.15,.86,.46],[.36,.66,1.14,.44]]){
  rod(0,y,z,h,v,.056,frame);
 }
 prop(0,.95,-.18,.27,.083,.33,dark);
 prop(0,1.14,.43,.69,.06,.066,dark);
 for(const j of [-1,1]){
  const foot=.42+.174*j*Math.sin(phase),front=.045+j*.174*Math.cos(phase);
  const knee=.76+j*.071*Math.sin(phase),reach=.21+j*.067*Math.cos(phase);
  rod(.16*j,1,-.16,knee,reach,.139,'#324153');
  rod(.16*j,knee,reach,foot,front,.124,'#324153');
  prop(.16*j,foot,front+.046,.14,.097,.24,dark);
  rod(.116*j,.39,0,foot-.043,front,.034,dark);
  rod(.243*j,1.47,.04,1.16,.43,.115,'#bf896d');
  piece(j<0?2:3,0,0,0,0,0,0);
  piece(j<0?4:5,j*.242,1.42,.116,.137,.25,.15,-.65);
 }
 piece(0,0,1.76,.15,.34,.35,.35);
 piece(6,0,1.945,.15,.39,.12,.43);
 piece(1,0,1.29,-.02,.43,.67,.32,.32);
 piece(7,0,0,0,0,0,0);
 if(id%3===1){
  prop(0,1.315,-.255,.39,.46,.2,'#3c505d',.32);
  prop(0,1.24,-.38,.29,.178,.056,'#506977',.32);
  for(const d of [-1,1])prop(d*.167,1.59,.048,.054,.073,.408,'#3c505d',.32);
 }
 piece(8,0,.385,0,.085,.15,.15);
};
