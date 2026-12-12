// Distances in model metres, durations in simulation seconds. All services are illustrative.
window.createFukuokaTransit=function({T,scene,city,streets,roads,naka,clamp,upload,height=()=>0}){
 const pi=Math.PI,white='#faf5e9',blue='#1b649b',ink='#173a50',tire='#253138';
 // Reuse geometry across cars, trains and vessels. Only submit trim near the viewer.
 function pool(geometry,capacity,lit=false){
  const mesh=new T.InstancedMesh(geometry,lit?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),capacity);
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  return mesh;
 }
 const boxes=pool(new T.BoxGeometry(),3200),rounds=pool(new T.SphereGeometry(.5,9,6),850);
 const lamps=pool(new T.BoxGeometry(),920,true),obj=new T.Object3D(),color=new T.Color();
 const pools=[boxes,rounds,lamps];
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
 const busRoute=service(city?
  [[753,292],[753,327],[689,327],[689,-55],[161,-55],[-482,-55],[-807,-55],[-807,218],[-436,218],[298,218],[705,218],[705,257],[753,257]]:
  [[-475,96],[64,96],[516,96],[726,96],[726,307],[232,307],[-475,307],[-808,307],[-808,96]],12);
 const busStops=city?[0,4,5,8,9]:[0,2,5,6];
 const taxis=service([[753,490],[753,501],[689,501],[689,431],[753,431]],6);
 const busAt=schedule(busRoute,busStops,14,9);
 // Advance the taxi rank one space after each pickup. Keep all queued cabs on the curb.
 const taxiCycle=36,interval=9,rankSpace=8;
 function taxiAt(seconds){
  const t=seconds%taxiCycle,slot=Math.floor(t/interval);
  if(slot===0&&t<6)return {...taxis.at(taxis.stations[0]),waiting:true,phase:t/6};
  if(slot===3){
   const step=travel(t-33,3);
   return taxis.at(taxis.stations[0]-rankSpace*(1-step));
  }
  return taxis.at(taxis.stations[0]+(taxis.length-rankSpace)*travel(t-6,21));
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
  part(0,bus?7.1:5.8,0,w-.26,.19,bus?12.5:3,paint);
  if(bus){
   part(0,4.92,0,3.34,.32,length,'#d44438');
   part(0,4.62,0,3.35,.15,length,'#e5913b');
   for(let i=-5;i<=5;i+=2)part(0,5.98,i,3.32,1.44,.12,white);
   part(0,7.32,-1,2.15,.37,5,night?'#899baa':'#b6c2c5',night?lamps:boxes);
   part(0,7.23,3.25,3,.11,.68,'#d84230',lamps);
   part(0,6.1,6.53,2.94,1.39,.12,ink);
   part(0,6.76,6.56,1.97,.25,.15,'#ffb850',lamps);
   for(const z of [0,5])part((city&&p.stop===0?-1:1)*1.68,5.53,z,.11,2.95,1.31,p.waiting?'#ffcd83':ink,p.waiting?lamps:boxes);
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
  const phase=time%32;
  for(const c of cars){
   const {vertical,line,dir,start,span,row,i}=c;
   const pos=start+(dir>0?c.pos:span-c.pos);
   let gap=(row[(i+1)%row.length].pos-c.pos+span)%span-9;
   if(vertical?phase<17||phase>=30:phase>=14){
    for(const v of vertical?streets:roads){
     const remaining=dir*(v-pos)-(vertical?(v===105?18:city?13:11.5)+11.6:22.6);
     if(remaining>=0)gap=Math.min(gap,remaining);
    }
   }
   if(vertical&&line===(city?697:-645)&&phase<23){
    const remaining=dir*((city?368:15)-pos)-9.6;
    if(remaining>=0)gap=Math.min(gap,remaining);
   }
   c.velocity=Math.max(0,Math.min(c.velocity+dt*2.5,c.top,Math.sqrt(Math.max(0,6*gap))));
   c.pos=(c.pos+Math.max(0,Math.min(gap,c.velocity*dt)))%span;
   const dawn=hour<6;
   if(i>=(peak?5:dawn?2:3))continue;
   const x=vertical?line+dir*2.7:pos,z=vertical?pos:line-dir*3;
   const kind=dawn&&c.id%10===0?'clean':c.id%(hour>=18?4:13)===0?'taxi':'car';
   vehicle({x,z,a:vertical?(dir<0?pi:0):dir*pi/2},kind,kind==='taxi'?'#353f4a':c.paint,close(x,z));
  }
 }
 const targets={},passengers=[];
 function train(local,elapsed,close){
  const x=local?945:977,n=local?4:6,dir=local?-1:1,spacing=local?23:27;
  const duration=local?58:44,wait=local?13:9,station=408;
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
   const length=spacing-(nose?7:1),shift=nose?-s*3:0;
   part(0,14.86,shift,6.74,5.14,length,paint);
   part(0,15.47,shift,6.8,1.49,length+.05,night?'#ffdca0':ink,night?lamps:boxes);
   part(0,14.16,shift,6.88,.53,length+.1,stripe);
   if(nose){
    part(0,14.41,s*6,6.75,4.29,16,paint,rounds);
    part(0,15.93,s*7,5,1.7,8,ink,rounds);
   }
   if(!close(x,center))continue;
   for(let j=-8;j<=8;j+=2)part(0,15.5,j+shift,6.84,1.57,.59,paint);
   for(const side of [-1,1]){
    part(0,14.95,shift+side*7,6.91,4.4,2.45,waiting?ink:'#a4b9c2');
    part(side*2,14,s*12.86,1.04,.34,.68,'#ffe7af',lamps);
   }
   part(0,17.55,shift,4,.48,8,'#adb9ba');
   if(night)part(0,17.61,shift,5.3,.18,length-.6,'#8599aa',lamps);
   if(waiting)for(let j=0;j<1+(i*7+Math.floor(elapsed/(duration+wait)))%3;j++){
    const q=clamp((t-arrive-j*.94)/4,0,1);
    if(q>0)passengers.push([x+3.4+q*2.6,center+dir*(shift+7)+q*(j-1)*5,15.12,pi/2,q,(local?40:0)+i*4+j]);
   }
  }
  return {x,z,a:dir<0?pi:0,waiting,arrived:t-arrive,dir};
 }
 function cruise(close){
  
  for(let i=0;i<(city?3:5);i++){
   const t=(time+i*53+68)%159;
   const z=city?(t<65?-765+940*travel(t,65):175+595*travel(t-78,81)):-634-32*i;
   const x=city?naka(z)+33*Math.exp(-(((z-175)/58)**2)):(time*8+425*i)%2070-1035;
   const a=city?Math.atan2(naka(z+1)-naka(z)-66*(z-175)/3364*Math.exp(-(((z-175)/58)**2)),1):pi/2;
   // Avoid drawing the cabin through the bridge deck.
   const bridge=city&&streets.some(line=>Math.abs(line-z)<13);
   if(!i)targets.boat={x,z,a,bridge,waiting:city&&t>=65&&t<78};
   if(bridge&&height(x,z)<4.6)continue;
   root(x,z,a);
   const y=(city?2.7:.42)+Math.sin(time*1.3+i)*.16;
   part(0,y,0,6.4,2,18,'#22596b');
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
 function aircraft(){
  const t=(time+14)%66;
  if(t>42)return;
  const y=314-t*4.4;
  root(-1070+t*51,-650+t*29,1.05);
  part(0,y,0,6,6,48,white,rounds);
  part(0,y+1,19,5,2.2,5,ink,rounds);
  part(0,y+5,-19,.76,11,6,blue);
  part(0,y+2,-17,17,.57,4,white);
  for(const s of [-1,1]){
   part(11*s,y,-1,21,1,6,white,boxes,s*.32);
   part(8*s,y-2,2,3.2,3.2,7,blue,rounds);
   part(s*20,y,-4,1,.6,1,s<0?'#ff4640':'#69ff94',lamps);
   if(t>24)part(s*1.7,y-3.6,0,1.3,2,2,tire);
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
  passengers.length=0;
  for(const mesh of pools)mesh.count=0;
  traffic(dt,hour,peak,close);
  const bus=targets.bus=busAt(roadTime+2);
  bus.lift=height(bus.x,bus.z);
  for(let i=0;i<(peak?4:hour<6?1:2);i++){
   const b=i?busAt(roadTime+2+bus.period*i/4):bus;
   vehicle(b,'bus',white,close(b.x,b.z));
   if(b.waiting&&close(b.x,b.z))for(let k=0;k<4;k++){
    const u=clamp((b.phase-.12*k)*1.8,0,1);
    const side=(city&&b.stop===0?-1:1)*(1.66+(1-u)*(city?4.86:b.stop<2?10.3:4.86));
    if(u<1)passengers.push([b.x+side*Math.cos(b.a)+k*.85*(1-u)*Math.sin(b.a),b.z-side*Math.sin(b.a)+k*.85*(1-u)*Math.cos(b.a),3.55,b.a-Math.sign(side)*pi/2,u,80+i*4+k]);
   }
  }
  if(city){
   targets.train=train(false,railTime+28,close);
   targets.local=train(true,railTime+14,close);
   const t=targets.train.arrived;
   if(t>=5&&t<36)for(let i=0;i<14;i++){
    const q=clamp((t-5-i*.6)/19,0,1);
    if(q<1)passengers.push([790-23*q,407+(i%4-1.5)*1.6+q*(i%2?40:-51),3.33,i%2?-0.55:-2.6,q,110+i]);
   }
   for(let i=0;i<4;i++){
    const taxi=taxiAt(time+interval*i);
    vehicle(taxi,'taxi',i%2?tire:white,close(taxi.x,taxi.z));
    if(taxi.waiting)passengers.push([747+4.7*taxi.phase,489.3,3.69,pi/2,taxi.phase,140+i]);
   }
   aircraft();
  }else seafront();
  cruise(close);
  for(const mesh of pools)upload(mesh);
 }
 return {targets,passengers,step,get clock(){return time}};
};
