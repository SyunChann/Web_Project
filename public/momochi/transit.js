// Distances in model metres, durations in simulation seconds. All services are illustrative.
window.createFukuokaTransit=function({T,scene,city,streets,roads,naka,clamp,upload,height=()=>0,airport}){
 const network=window.fukuokaTraffic,rail=network.rails;
 const pi=Math.PI,white='#faf5e9',blue='#1b649b',ink='#173a50',tire='#253138';
 // Reuse geometry across cars, trains and vessels. Only submit trim near the viewer.
 function pool(geometry,capacity,lit=false){
  const mesh=new T.InstancedMesh(geometry,lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),capacity);
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return mesh;
 }
 const boxes=pool(new T.BoxGeometry(),city?5000:3200),rounds=pool(new T.SphereGeometry(.5,9,6),850);
 const lamps=pool(new T.BoxGeometry(),city?1800:920,true),obj=new T.Object3D(),color=new T.Color();
 // One reusable, tapered shell for both ends of the express.
 const noseVertices=[],faces=[];
 const sections=[[0,3.37,5.08],[.16,3.36,4.99],[.32,3.26,4.61],[.56,3.09,3.5],[.8,2.73,2.36],[.94,1.94,1.86],[1,.56,1.56]];
 const slices=16;
 sections.forEach(([along,r,top],i)=>{
  for(let j=0;j<slices;j++){
   const a=2*Math.PI*j/slices,k=i*slices+j,n=i*slices+(j+1)%slices;
   const curve=v=>Math.sign(v)*Math.abs(v)**(.48+.36*along);
   noseVertices.push(r*curve(Math.cos(a)),(top+.42)/2+(top-.42)/2*curve(Math.sin(a)),along);
   if(i)faces.push(k-slices,n-slices,k,n-slices,n,k);
   if(i===sections.length-1&&j>0&&j<slices-1)faces.push(i*slices,k,n);
  }
 });
 const shell=new T.BufferGeometry();
 shell.setAttribute('position',new T.Float32BufferAttribute(noseVertices,3));
 shell.setIndex(faces);shell.computeVertexNormals();
 const noses=pool(shell,2);
 const pools=[boxes,rounds,lamps,noses];
 let lift=0,pitch=0,time=0,night=false,near=false,rootX,rootZ,sin,cos,yaw;
 function root(x,z,a=0){
  lift=pitch=0;rootX=x;rootZ=z;yaw=a;sin=Math.sin(a);cos=Math.cos(a);
 }
 function part(x,y,z,w,h,d,paint,mesh=boxes,turn=0,bank=0){
  const i=mesh.count++;
  obj.position.set(rootX+x*cos+z*sin,y+lift-z*Math.sin(pitch),rootZ+z*cos-x*sin);
  obj.rotation.set(pitch,yaw+turn,bank,'YXZ');obj.scale.set(w,h,d);
  obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(paint));
 }
 function service(points,radius){
  // Rounded corners and an arc-length table keep speeds constant around bends.
  const curve=new T.CurvePath();
  const nodes=points.map(([x,z])=>new T.Vector3(x,0,z));
  const corners=nodes.map((p,i)=>{
   const toward=q=>p.clone().lerp(q,Math.min(.35,radius/p.distanceTo(q)));
   return [toward(nodes.at(i-1)),p,toward(nodes[(i+1)%nodes.length])];
  });
  const stations=[];
  for(const [i,[a,b,c]] of corners.entries()){
   const bend=new T.QuadraticBezierCurve3(a,b,c);
   stations.push((curve.getLength()||0)+bend.getLength()/2);
   curve.add(bend);
   curve.add(new T.LineCurve3(c,corners[(i+1)%nodes.length][0]));
  }
  const length=curve.getLength();
  function at(distance){
   const p=curve.getPoint(((distance%length+length)%length)/length);
   const q=curve.getPoint((((distance+.4)%length+length)%length)/length);
   return {x:p.x,z:p.z,a:Math.atan2(q.x-p.x,q.z-p.z)};
  }
  return {at,stations,length};
 }
 // Trapezoidal velocity profile with a stop at either end.
 function travel(t,duration){
  t=clamp(t/duration,0,1);
  return (t<.15?t*t/.3:t>.85?.85-(1-t)**2/.3:t-.075)/.85;
 }
 function schedule(route,stops,speed,dwell){
  const legs=stops.map((stop,i)=>{
   const start=route.stations[stop],end=route.stations[stops[(i+1)%stops.length]];
   const length=end>start?end-start:route.length-start+end;
   return {start,length,duration:length/(speed*.85)};
  });
  const period=legs.reduce((sum,leg)=>sum+leg.duration+dwell,0);
  return elapsed=>{
   let t=elapsed%period;
   for(const [i,leg] of legs.entries()){
    if(t<leg.duration+dwell)return {...route.at(leg.start+leg.length*travel(t-dwell,leg.duration)),stop:i,waiting:t<dwell,phase:t/dwell,period};
    t-=leg.duration+dwell;
   }
  };
 }
 const {stationX,laneX,exitLine,bays:[busBay,cabBay]}=network;
 const transfers=city?window.createFukuokaTransfers(network):null;
 transfers?.prime();
 const crossing=network.crossing(city);
 const north=stationX-8,south=stationX+8;
 const busRoute=airport?null:service(city?
  [[laneX,busBay.z],[laneX,busBay.outlet],[north,busBay.outlet],[north,-55],[161,-55],[-482,-55],[-807,-55],[-807,218],[-436,218],[298,218],[south,218],[south,busBay.inlet],[laneX,busBay.inlet]]:
  [[-475,96],[64,96],[516,96],[726,96],[726,307],[232,307],[-475,307],[-808,307],[-808,96]],9);
 const busStops=city?[0,4,5,8,9]:[0,2,5,6];
 const busAt=city||airport?null:schedule(busRoute,busStops,14,9);
 // Each bus advances along the route up to the next stop or red light.
 // Locate stop lines once by projecting their world coordinates onto the route.
 function locate(route,x,z){
  let best=0,dist=Infinity;
  for(let d=0;d<route.length;d+=3){
   const p=route.at(d),delta=(p.x-x)**2+(p.z-z)**2;
   if(delta<dist){dist=delta;best=d}
  }
  for(let step=1.5;step>.015;step/=2){
   for(const k of [-1,1]){
    const p=route.at(best+k*step),delta=(p.x-x)**2+(p.z-z)**2;
    if(delta<dist){dist=delta;best+=k*step}
   }
  }
  return best;
 }
 const gates=[];
 if(city){
  const gate=(x,z,key)=>gates.push({d:locate(busRoute,x,z),key});
  gate(exitLine+7.25,busBay.outlet,'exit');
  gate(laneX,busBay.z+21-7.3,'transfer');
  for(const z of streets){
   if(z>=-64&&z<=227)gate(north,z+28.25,'ns');
   if(z> -64&&z<=227)gate(-807,z-28.25,'ns');
  }
  for(const x of roads){
   if(x>=-815&&x<stationX)gate(x+26.25,-55,'ew');
   if(x> -815&&x<=stationX)gate(x-26.25,218,'ew');
  }
 }
 const busStates=city?Array.from({length:4},(_,i)=>({
  d:busRoute.stations[busStops[i]],stop:i,dwell:i?0:7,speed:0
 })):[];
 function cityBus(b,delta){
  const {length,stations}=busRoute;
  const ahead=d=>(d-b.d+length)%length;
  let left=delta;
  while(left>1e-7){
   const dt=Math.min(.1,left),lights=network.lights(time-left);left-=dt;
   if(b.dwell>0){b.dwell=Math.max(0,b.dwell-dt);continue}
   const next=(b.stop+1)%busStops.length,station=stations[busStops[next]],toStop=ahead(station);
   let gap=toStop;
   for(const {d,key} of gates){
    const distance=ahead(d);
    if(key==='transfer'?transfers.holds.bus:lights[key]!==0)gap=Math.min(gap,distance>length-.0001?0:distance);
   }
   const inBay=b.d<stations[2]||b.d>stations[11];
   b.speed=Math.min(b.speed+dt*3,inBay?8:16,Math.sqrt(7*gap));
   const travel=Math.min(gap,b.speed*dt);
   b.d=(b.d+travel)%length;
   if(gap-travel<.00001){
    b.speed=0;
    if(toStop-travel<.00001){b.d=station;b.stop=next;b.dwell=9}
   }
  }
  return {...busRoute.at(b.d),stop:b.stop,waiting:b.dwell>0,phase:1-b.dwell/9,held:!b.dwell&&!b.speed};
 }
 // The leading cab waits at the exit. Cabs behind it advance a single space
 // while that car returns to the tail before through traffic resumes.
 const taxiRoute=city?service([[laneX,cabBay.z+8],[laneX,cabBay.outlet],[north,cabBay.outlet],
  [north,cabBay.inlet],[laneX,cabBay.inlet]],7):null;
 const taxiExit=city?locate(taxiRoute,exitLine+3.5,cabBay.outlet):0;
 function taxiAt(seconds,i){
  const t=seconds%32,slot=(i-Math.floor(seconds/32)%4+4)%4;
  const [rank,,outlet,inlet,back]=taxiRoute.stations,length=taxiRoute.length;
  const blend=(a,b,start,duration)=>a+(b-a)*travel(t-start,duration);
  if(slot===0){
   const d=t<6?blend(taxiExit,outlet,2,4):t<13?outlet+(inlet-outlet)*(t-6)/7:
    t<21?inlet+(back-inlet)*(t-13)/8:blend(back,rank+length-18,21,6);
   return taxiRoute.at(d);
  }
  const d=slot===1?blend(rank,taxiExit,12,12):rank-(slot-1)*9+9*travel(t-15,4);
  return {...taxiRoute.at(d),waiting:slot===1&&t<12,phase:t/12};
 }
 const cars=[];
 for(const [vertical,lines] of [[false,streets],[true,roads]]){
  const start=vertical?(city?-815:-300):-1086,span=(vertical?815:1086)-start;
  for(const line of lines)for(const dir of [-1,1]){
   const row=[];
   for(let i=0;i<5;i++){
    const id=cars.length;
    const car={id,line,dir,vertical,start,span,row,i,pos:(i*span/5+id*57%129)%span,velocity:11,top:11+id%7,
     paint:[white,'#b94f41',blue,'#ecd291','#42505d',white,'#678488'][id%7]};
    row.push(car);cars.push(car);
   }
  }
 }
 function vehicle(p,kind,paint,close){
  const bus=kind==='bus',taxi=kind==='taxi',clean=kind==='clean';
  const length=bus?13:clean?6:5.4,w=bus?3.25:2.5;
  root(p.x,p.z,p.a);lift=height(p.x,p.z);
  if(lift) pitch=Math.atan2(height(p.x-sin,p.z-cos)-height(p.x+sin,p.z+cos),2);
  part(0,bus?5.47:4.6,0,w,bus?3.18:1.09,length,paint);
  part(0,bus?5.98:5.32,0,w-(bus?-.04:.34),bus?1.4:.84,bus?length-.3:3.1,bus&&night?'#ffe1a3':ink,bus&&night?lamps:boxes);
  if(!close)return;
  if(spray.length<54&&(p.velocity!==undefined?p.velocity>.6:!p.waiting))spray.push({x:p.x,z:p.z,a:p.a,y:3.73+lift,w,length});
  part(0,bus?7.1:5.8,0,w-.26,.19,bus?12.5:3,paint);
  if(bus){
   part(0,4.92,0,3.34,.32,length,'#d44438');
   part(0,4.62,0,3.35,.15,length,'#e5913b');
   for(let i=-5;i<=5;i+=2)part(0,5.98,i,3.32,1.44,.12,white);
   part(0,7.32,-1,2.15,.37,5,night?'#899baa':'#b6c2c5',night?lamps:boxes);
   part(0,7.23,3.25,3,.11,.68,'#d84230',lamps);
   part(0,6.1,6.53,2.94,1.39,.12,ink);
   part(0,6.76,6.56,1.97,.25,.15,'#ffb850',lamps);
   for(const z of [0,5])part((airport||city&&p.stop===0?-1:1)*1.68,5.53,z,.11,2.95,1.31,p.waiting?'#ffcd83':ink,p.waiting?lamps:boxes);
  }
  if(kind==='patrol'){
   part(0,5.36,-1.66,2.38,1.38,2.48,paint);
   part(0,6.07,.74,1.62,.39,.54,'#ff9c24',lamps);
   for(const side of [-1,1])part(side*1.26,4.82,0,.05,.28,5.32,'#384b54');
  }
  if(taxi)part(0,6.12,0,.9,.41,.62,'#ffdc71',lamps);
  if(clean){
   part(0,5.58,-1,2.34,1.9,3,'#4b9880');
   part(0,6.75,0,1.5,.27,.4,'#ff9e38',lamps);
  }
  for(const s of [-1,1]){
   for(const end of [-1,1])part(s*w*.47,4.17,end*length*.32,.37,1.04,1.04,tire,rounds);
   part(s*w*.32,4.58,length*.5,.5,.26,.13,'#fff7dc',lamps);
   part(s*w*.32,4.58,-length*.5,.5,.24,.12,'#ff4536',lamps);
   if(clean)part(s*1.32,3.9,2.5,1.8,.37,1.8,'#586360',rounds,time*8);
  }
 }
 function traffic(dt,hour,peak,close){
  // Aligned with signals at the junctions and the pedestrian crossing.
  const lights=network.lights(time);
  for(const c of cars){
   const {vertical,line,dir,start,span,row,i}=c;
   const pos=start+(dir>0?c.pos:span-c.pos);
   let gap=(row[(i+1)%row.length].pos-c.pos+span)%span-9;
   if((vertical?lights.ns:lights.ew)!==0){
    for(const v of vertical?streets:roads){
     const remaining=dir*(v-pos)-(vertical?(v===105?18:city?13:11.5)+11.6:22.6);
     if(remaining>=-.0001)gap=Math.min(gap,Math.max(0,remaining));
    }
   }
   if(vertical&&line===crossing.x){
    const stopBefore=(z,setback)=>{
     const remaining=dir*(z-pos)-setback;
     if(remaining>=-.0001)gap=Math.min(gap,Math.max(0,remaining));
    };
    if(lights.crossing!==0)stopBefore(crossing.z,9.6);
    if(city&&lights.ns!==0){
     for(const bay of network.bays)stopBefore(bay.outlet,13.6);
     stopBefore(cabBay.inlet,13.6);
    }
   }
   c.velocity=Math.max(0,Math.min(c.velocity+dt*2.5,c.top,Math.sqrt(Math.max(0,6*gap))));
   c.pos=(c.pos+Math.max(0,Math.min(gap,c.velocity*dt)))%span;
   const dawn=hour<6;
   if(i>=(peak?5:dawn?2:3))continue;
   const x=vertical?line+dir*2.7:pos,z=vertical?pos:line-dir*3;
   const kind=dawn&&c.id%10===0?'clean':c.id%(hour>=18?4:13)===0?'taxi':'car';
   vehicle({x,z,a:vertical?(dir<0?pi:0):dir*pi/2,velocity:c.velocity},kind,kind==='taxi'?'#353f4a':c.paint,close(x,z));
  }
 }
 const targets={},passengers=[],spray=[];
 function train(local,elapsed,close){
  const x=rail.first+(local?rail.local:rail.express)*rail.spacing,n=local?4:6,dir=local?-1:1,spacing=local?23:27;
  const duration=local?58:44,wait=local?13:9,station=rail.center;
  const start=-dir*804,end=-start;
  const t=elapsed%(duration+wait),arrive=duration*Math.abs(station-start)/Math.abs(end-start);
  const z=t<arrive?start+(station-start)*travel(t,arrive):
   station+(end-station)*travel(t-arrive-wait,duration-arrive);
  const waiting=t>=arrive&&t<arrive+wait;
  const paint=local?'#d7d9d5':'#f7f8f4',stripe=local?'#ce3727':'#165aaf';
  for(let i=0;i<n;i++){
   const center=z+dir*(i-(n-1)/2)*spacing;
   if(Math.abs(center)>820)continue;
   root(x,center,dir<0?pi:0);
   const nose=!local&&(i===0||i===n-1),s=i===0?-1:1;
   const end=spacing/2-.35,tip=nose?11:0,shift=-s*tip*.5,length=2*end-tip;
   const floor=rail.top+.85,doors=nose?[-s*7]:[-7,7];
   part(0,floor+2.15,shift,6.74,4.3,length,paint);
   part(0,floor+2.66,shift,6.8,1.23,length-.05,night?'#ffdca0':ink,night?lamps:boxes);
   part(0,floor+1.72,shift,6.85,.38,length-.04,stripe);
   part(0,floor+4.35,shift,6.22,.16,length,paint);
   if(nose){
    const join=end-tip;
    part(0,rail.top,s*(join-.12),1,1,tip+.12,paint,noses,s<0?pi:0);
    part(0,rail.top+4.31,s*(join+4.11),5.3,.56,4.36,ink,rounds,0);
    // Windshield follows the slope of the shell.
    obj.rotation.set(s*.39,yaw,0,'YXZ');obj.updateMatrix();rounds.setMatrixAt(rounds.count-1,obj.matrix);
    for(const j of [-1,1])part(j*1.47,rail.top+1.94,s*(end-1.03),.98,.39,1.05,s>0?'#fff1c9':'#bf4138',lamps);
   }else if(local&&(i===0||i===n-1)){
    part(0,floor+2.67,s*end,5.95,1.84,.12,ink);
    for(const j of [-1,1])part(j*2.3,floor+1.37,s*(end+.02),.81,.37,.13,s>0?'#ffe7af':'#c33f38',lamps);
   }
   if(i<n-1)part(0,floor+1.95,spacing/2,5.35,3.66,.73,'#444b51');
   for(const j of [-1,1]){
    part(0,rail.top+.46,j*(end-4.1),4.8,.9,3.26,tire);
   }
   if(!close(x,center))continue;
   for(let j=-length/2+1;j<length/2;j+=2.15)part(0,floor+2.66,j+shift,6.84,1.27,.44,paint);
   for(const door of doors){
    part(0,15.74,door,6.87,2.92,2.09,'#a4b9c2');
    part(0,16.08,door,6.9,.91,1.48,ink);
    // East-side platform even when a local train faces north.
    if(waiting&&t-arrive<wait-.65)part(dir*3.48,16.16,door,.13,2.33,1.87,ink);
   }
   part(0,floor+4.58,shift,3.5,.39,Math.min(8,length*.43),'#adb9ba');
   if(waiting&&!transfers)for(let j=0;j<1+(i*7+Math.floor(elapsed/(duration+wait)))%3;j++){
    const q=clamp((t-arrive-j*.94)/4,0,1),door=doors[j%doors.length];
    if(q>0)passengers.push([x+3.7+q*3.28,center+dir*door+q*(j-1)*3.4,15.06,pi/2,q,(local?40:0)+i*4+j]);
   }
  }
  return {x,z,a:dir<0?pi:0,waiting,arrived:t-arrive,dir,trip:Math.floor(elapsed/(duration+wait))};
 }
 const landing=city?network.landing(naka):null;
 function cruise(close){
  
  for(let i=0;i<(city?3:5);i++){
   const t=(time+i*53+68)%159;
   const z=city?(t<65?-765+(landing.z+765)*travel(t,65):landing.z+(770-landing.z)*travel(t-78,81)):-634-32*i;
   const x=city?landing.course(z):(time*8+425*i)%2070-1035;
   const a=city?Math.atan2(landing.course(z+.5)-landing.course(z-.5),1):pi/2;
   // Avoid drawing the cabin through the bridge deck.
   const bridge=city&&streets.some(line=>Math.abs(line-z)<13);
   if(!i)targets.boat={x,z,a,bridge,waiting:city&&t>=65&&t<78};
   if(bridge&&height(x,z)<4.6)continue;
   root(x,z,a);
   const y=(city?2.7:.42)+Math.sin(time*1.3+i)*.16;
   part(0,y,0,city?landing.beam*2:6.4,2,18,'#22596b');
   part(0,y+1.46,0,5.9,1.74,14,white);
   part(0,y+2.47,0,6,1.22,12,ink);
   part(0,y+3.27,0,6.36,.36,13,white);
   if(!city){
    part(0,y+11,0,.28,17,.28,white);
    for(let j=0;j<16;j++)part(.38,y+4+j,.27*(16-j),.17,1.1,.55*(16-j),i%2?'#f8e4ad':white);
   }
   if(!close(x,z))continue;
   for(const side of [-1,1]){
    if(night)part(side*3.14,y+2.15,0,.19,.29,13,'#ffbc6c',lamps);
    if(city&&Math.abs(z-landing.z)<39)continue;
    for(let j=0;j<6;j++)part(side*(3.5+j*.84),y+.08,-7-j*3+(time*5%3),.53,.08,2.62,'#b0e0e4',boxes,-side*.26);
   }
  }
 }
 function seafront(){
  for(let i=0;i<5;i++){
   const jet=i<2,a=time*(jet?.21:.083)+i*2.4;
   const x=162+i*43+Math.sin(a)*82,z=-553+Math.cos(a)*34;
   root(x,z,Math.atan2(82*Math.cos(a),-34*Math.sin(a)));
   const y=.84+Math.sin(4*a)*.18;
   part(0,y,0,jet?2.2:1.2,jet?.83:.32,4.7,jet?'#ef6838':white,rounds);
   part(0,y+1.02,0,.53,1,.45,i%2?'#e68943':ink);
   part(0,y+1.75,.08,.43,.45,.44,'#c98752',rounds);
   for(const s of [-1,1]){
    part(s*.18,y+.6,0,.22,.95,.24,ink);
    part(s*.44,y+1.24,.15,.5,.19,.2,ink);
    part(s*1.05,y-.18,-3.63,.54,.1,4.24,'#bcebee',boxes,-s*.35);
   }
  }
 }
 // Instance each aircraft as a complete shell instead of moving individual
 // panels each frame. Other maps do not allocate aircraft geometry.
 function jetModel(detail){
  const model={};
  for(const [key,faces] of Object.entries(window.fukuokaJet(detail))){
   if(!faces.length)continue;
   const geometry=new T.BufferGeometry(),pos=[],colors=[];
   for(const [paint,a,b,c] of faces){
    pos.push(...a,...b,...c);
    color.set(paint);
    for(let j=0;j<3;j++)colors.push(color.r,color.g,color.b);
   }
   geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geometry.computeVertexNormals();
   const mesh=model[key]=pool(geometry,airport.planes.length+2,key==='cabin');
   mesh.material.vertexColors=true;
   mesh.material.side=T.DoubleSide;
   mesh.receiveShadow=true;
   pools.push(mesh);
  }
  return model;
 }
 const jets=airport?[jetModel(false),jetModel(true)]:null;
 const shadow=airport?pool(new T.PlaneGeometry().rotateX(-pi/2),airport.planes.length+2,true):null;
 if(shadow){
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const ctx=tile.getContext('2d');
  ctx.filter='blur(3px)';ctx.fillStyle='#fff';
  ctx.beginPath();ctx.ellipse(64,64,8,55,0,0,pi*2);ctx.fill();
  for(const dir of [-1,1]){
   ctx.beginPath();ctx.moveTo(64,49);ctx.lineTo(64+dir*52,84);ctx.lineTo(64+dir*52,89);
   ctx.lineTo(64,78);ctx.fill();
   ctx.beginPath();ctx.moveTo(64,99);ctx.lineTo(64+dir*21,118);ctx.lineTo(64,112);ctx.fill();
  }
  Object.assign(shadow.material,{transparent:true,depthWrite:false,map:new T.CanvasTexture(tile)});
  pools.push(shadow);
 }
 function aircraft(u,v,y,heading,livery,detail=true,climb=0){
  const [x,z]=window.fukuokaAirport.point(u,v);
  root(x,z,window.fukuokaAirport.angle+heading);
  if(y<7){
   shadow.material.opacity=night?.17:.36;
   part(-.78,2.53,1,43,1,43,'#172029',shadow);
  }
  lift=y;pitch=-climb;
  const jet=jets[detail?1:0];
  part(0,0,0,1,1,1,'#ffffff',jet.shell);
  part(0,0,0,1,1,1,livery,jet.paint);
  if(y<22)part(0,0,0,1,1,1,'#ffffff',jet.gear);
  if(detail)part(0,0,0,1,1,1,night?'#ffde9f':ink,jet.cabin);
  if(night){
   for(const side of [-1,1]){
    part(side*17.5,4.64,-7.4,.29,.19,.28,side>0?'#54ffad':'#ff3e37',lamps);
    if(y<32)part(side*2.6,2.83,3.37,.42,.28,.32,'#fff5cb',lamps);
   }
   if(time%1.4<.17)part(0,5.49,2.46,.32,.18,.32,'#ff3939',lamps);
  }
 }
 function airportTraffic(close){
  const {departure,arrival,point,angle}=window.fukuokaAirport;
  const outgoing=departure(time%179);
  for(const pose of [outgoing,arrival((time+42)%277)]){
   const {u,v,h,y,pitch,status}=pose;
   const [x,z]=point(u,v);
   if(pose===outgoing)targets.plane={x,z,y,a:angle+h,status};
   aircraft(u,v,y,h,pose===outgoing?blue:redTail,close(x,z),pitch);
  }
  for(const [u,v,heading,c] of airport.planes){
   const [x,z]=point(u,v);
   aircraft(u,v,2.4,heading,c,close(x,z));
  }
  for(const path of airport.traffic){
   const {at,length}=path.route;
   const count=path.service?5:path.shuttle?2:night?3:6;
   for(let j=0;j<count;j++){
    const p=path.shuttle?path.timetable(time+j*path.period/count):at((time*path.speed+j*length/count)%length);
    if(p.waiting&&close(p.x,p.z)){
     for(let k=0;k<4;k++){
      const q=clamp(p.phase*1.72-k*.19,0,1);
      if(q>=1)continue;
      const dx=-1.8-(1-q)*8,dz=3.5-k*.94;
      passengers.push([p.x+dx*Math.cos(p.a)+dz*Math.sin(p.a),p.z-dx*Math.sin(p.a)+dz*Math.cos(p.a),3.88,p.a+pi/2,q,360+k+j*4]);
     }
    }
    if(!j&&path.shuttle)targets.shuttle=p;
    if(path.service){
     vehicle(p,'patrol',j%2?'#e2aa36':white,close(p.x,p.z));
     continue;
    }
    vehicle(p,path.shuttle?'bus':j%3?'car':'taxi',path.shuttle?'#b0d7d5':j%2?'#fff5e5':'#596c79',close(p.x,p.z));
   }
  }
 }
 const redTail='#c93442';
 if(airport)for(const p of airport.traffic){
  p.route=service(p.points,10);
  if(p.shuttle){
   p.timetable=schedule(p.route,p.platforms,p.speed,9);
   p.period=p.timetable(0).period;
  }
 }
 let railTime=0,roadTime=0;
 function step(dt,hour,detail,view){
  const peak=hour>=7&&hour<10||hour>=17&&hour<20;
  time+=dt;railTime+=dt*(peak?1.3:hour<6?.66:1);
  roadTime+=dt;
  near=detail;night=hour<6||hour>=17;
  boxes.material.emissive.set(night?0x192535:0);
  const close=(x,z)=>near&&Math.abs(view.x-x)<view.range&&Math.abs(view.z-z)<view.range;
  passengers.length=0;spray.length=0;
  for(const mesh of pools)mesh.count=0;
  if(airport){
   airportTraffic(close);
   for(const mesh of pools)upload(mesh);
   return;
  }
  traffic(dt,hour,peak,close);
  const services=city?busStates.map(state=>cityBus(state,dt)):null;
  const bus=targets.bus=city?services[0]:busAt(roadTime+2);
  bus.lift=height(bus.x,bus.z);
  for(let i=0;i<(peak?4:hour<6?1:2);i++){
   const b=city?services[i]:i?busAt(roadTime+2+bus.period*i/4):bus;
   vehicle(b,'bus',white,close(b.x,b.z));
   if(!city&&b.waiting&&close(b.x,b.z))for(let k=0;k<4;k++){
    const u=clamp((b.phase-.12*k)*1.8,0,1);
    const side=(city&&b.stop===0?-1:1)*(1.66+(1-u)*(city?4.86:b.stop<2?10.3:4.86));
    if(u<1)passengers.push([b.x+side*Math.cos(b.a)+k*.85*(1-u)*Math.sin(b.a),b.z-side*Math.sin(b.a)+k*.85*(1-u)*Math.cos(b.a),city&&b.stop===0?3.94:3.88,b.a-Math.sign(side)*pi/2,u,80+i*4+k]);
   }
  }
  if(city){
   targets.train=train(false,railTime+28,close);
   targets.local=train(true,railTime+14,close);
   const taxis=[];
   for(let i=0;i<4;i++){
    const taxi=taxiAt(time,i);taxis.push(taxi);
    vehicle(taxi,'taxi',i%2?tire:white,close(taxi.x,taxi.z));

   }
   transfers.step(dt,hour,{train:targets.train,local:targets.local,buses:services.slice(0,peak?4:hour<6?1:2),taxis,taxiPhase:time%32});
  }else seafront();
  cruise(close);
  for(const mesh of pools)upload(mesh);
 }
 return {targets,passengers,spray,transfers,step,get clock(){return time}};
};
