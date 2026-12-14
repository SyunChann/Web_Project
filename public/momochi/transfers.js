// One passenger identity is retained from a train door to the gate and boarding.
// Coordinates match the station stairs, concourse and marked terminal crossings.
window.createFukuokaTransfers=function(network){
 const actors=[],seen=new Map(),holds={bus:false,taxi:false};
 let serial=0;
 const {rails,laneX,bays:[busBay,cabBay]}=network;
 const busCross=busBay.z+21,taxiCross=cabBay.z+21;
 const anchor={bus:[747,busBay.z,3.98],taxi:[747,cabBay.z+8,3.98]};
 function walk(p,points,next){p.points=points;p.edge=0;p.next=next;p.walking=true}
 function advance(p,dt){
  let distance=dt*p.speed;p.walking=false;
  while(p.edge<p.points.length){
   const q=p.points[p.edge],dx=q[0]-p.x,dz=q[1]-p.z,dy=q[2]-p.y,length=Math.hypot(dx,dz,dy);
   if(length<.001){p.edge++;continue}
   const horizontal=Math.hypot(dx,dz);
   if(horizontal>.05&&actors.some(q=>{
    if(q===p||q.delay>0||Math.abs(q.y-p.y)>.65||q.stage==='board')return false;
    const along=((q.x-p.x)*dx+(q.z-p.z)*dz)/horizontal;
    const across=Math.abs((q.x-p.x)*dz-(q.z-p.z)*dx)/horizontal;
    return along>.02&&along<.87&&across<.43&&(q.id<p.id||!q.walking);
   }))return;
   p.a=Math.atan2(dx,dz);p.walking=true;
   if(distance<length){const t=distance/length;p.x+=dx*t;p.z+=dz*t;p.y+=dy*t;return}
   p.x=q[0];p.z=q[1];p.y=q[2];distance-=length;p.edge++;
  }
  p.walking=false;p.stage=p.next;
 }
 function spawn(state,local,hour){
  if(!state||!state.waiting||state.arrived<1||hour<6)return;
  const key=(local?'local':'express')+'/'+state.trip;
  if(seen.has(key))return;seen.set(key,true);
  if(seen.size>12)seen.delete(seen.keys().next().value);
  const n=local?4:6,spacing=local?23:27,dir=local?-1:1;
  for(let i=0;i<3&&actors.length<112;i++){
   const car=local?i:i*2,center=rails.center+dir*(car-(n-1)/2)*spacing;
   const door=!local&&(car===0||car===n-1)?(car===0?7:-7):-7;
   const z=center+dir*door,x=state.x,platform=x+rails.platformOffset;
   let destination=['bus','taxi','exit'][(serial+Number(local))%3];
   if(actors.filter(p=>p.destination===destination).length>=9)destination='exit';
   const p={id:80000+serial++,x:x+3.7,z,y:15.06,a:Math.PI/2,speed:1.38+i*.12,
    destination,stage:'walk',delay:i*1.25,role:i%2?'commuter':'luggage',walked:0};
   walk(p,[[platform,z,15.06],[platform,300,15.06],[platform,274,3.33],[790,274,3.33],[768,274,3.33]],'gate');
   actors.push(p);
  }
 }
 function step(dt,hour,{train,local,buses=[],taxis=[],taxiPhase=32}){
  spawn(train,false,hour);spawn(local,true,hour);
  holds.bus=holds.taxi=false;
  for(const p of actors){
   if(p.delay>0){p.delay-=dt;p.walking=false;continue}
   p.walked+=dt;
   if(p.stage==='gate'){
    if(p.destination==='exit')walk(p,[[768,352,3.33],[717,352,3.33]],'done');
    else{
     const cross=p.destination==='bus'?busCross:taxiCross;
     walk(p,[[768,cross,3.33],[761.7,cross,3.88]],'crossWait');
    }
    p.stage='walk';
   }
   if(p.stage==='crossWait'){
    const vehicles=p.destination==='bus'?buses:taxis,cross=p.destination==='bus'?busCross:taxiCross;
    const clear=vehicles.every(v=>Math.abs(v.x-laneX)>12||Math.abs(v.z-cross)>(p.destination==='bus'?16:9));
    // Taxis keep their 32-second signal cycle. Cross at the start of their
    // stationary period so the full group clears before the rank advances.
    if(clear&&(p.destination!=='taxi'||taxiPhase<1)){
     walk(p,[[747,cross,3.98]],'queue');p.stage='cross';
    }
   }
   if(p.stage==='cross'){
    holds[p.destination]=true;advance(p,dt);
   }else if(p.stage==='walk'||p.stage==='board')advance(p,dt);
   if(p.stage==='queue'){
    const queue=actors.filter(q=>q.destination===p.destination&&q.stage==='queue').sort((a,b)=>a.id-b.id);
    const rank=queue.indexOf(p),base=anchor[p.destination],target=[base[0],base[1]+rank*1.08,base[2]];
    p.points=[target];p.edge=0;p.next='queue';advance(p,dt);
    p.a=Math.PI/2;
    if(rank===0&&Math.hypot(p.x-target[0],p.z-target[1])<.12){
     const vehicles=p.destination==='bus'?buses:taxis;
     const vehicle=vehicles.find(v=>v.waiting&&(p.destination!=='bus'||v.stop===0)&&v.phase<.32&&Math.abs(v.x-laneX)<1&&Math.abs(v.z-base[1])<2);
     if(vehicle&&!actors.some(q=>q.stage==='board'&&q.destination===p.destination)){
      walk(p,[[vehicle.x-(p.destination==='bus'?1.73:1.39),vehicle.z,3.94]],'done');p.stage='board';
     }
    }
   }
   if(p.stage==='board'&&p.destination==='taxi')holds.taxi=true;
  }
  // Keep the marked crossing clear until the last foot has reached the island.
  for(const p of actors)if(p.stage==='cross')holds[p.destination]=true;
  for(let i=actors.length-1;i>=0;i--)if(actors[i].stage==='done')actors.splice(i,1);
 }
 function prime(){
  if(actors.length||serial)return;
  // These visitors were already waiting when the map opened.
  for(const destination of ['bus','taxi'])for(let i=0;i<2;i++){
   const base=anchor[destination];
   actors.push({id:80000+serial++,x:base[0],z:base[1]+i*1.08,y:base[2],a:Math.PI/2,speed:1.45,
    destination,stage:'queue',delay:0,role:i?'commuter':'luggage',walked:0,walking:false});
  }
 }
 return {actors,holds,step,prime};
};
