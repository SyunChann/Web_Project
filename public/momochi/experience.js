window.createCityExperience=function({T,scene,city,east,paths,transit,height,skyAt,manual,focus,play,wake,clamp,view}){
 const $=selector=>document.querySelector(selector);
 const panel=$('#explore'),open=$('#experience'),name=$('#tripName'),slider=$('#hours');
 const camera=new T.PerspectiveCamera(67,1,.09,430);
 const routes=east?[
  ['하카타역 동쪽',x=>x.airportPath==='east'],
  ['공항 국제선',x=>x.airportPath==='intl'],
  ['공항 국내선',x=>x.airportPath==='dom'],
  ['국내선 전망 데크',x=>x.airportPath==='roof']
 ]:city?[
  ['강변 야타이',x=>x.spans[0].z===-45&&x.spans.length===25],
  ['구시다 신사',x=>x.width===10&&x.spans[0].x===177],
  ['하카타역 광장',x=>x.spans[0].x===768],
  ['텐진 상점가',x=>x.spans[0].x===-771],
  ['캐널시티',x=>x.loop&&x.spans[0].x===178],
  ['나카스 이자카야 거리',x=>x.shops],
  ['나카강 다리',x=>x.bridge],
  ['텐진 중앙공원',x=>x.spans[0].x===-406]
 ]:[
  ['해변 데크',x=>x.spans[0].x===-924],
  ['마리존 부두',x=>x.marizon],
  ['모모치 물가',x=>x.beach],
  ['타워 광장',x=>x.loop&&x.spans[0].z===-284],
  ['박물관 정원',x=>x.loop&&x.spans[0].z===128],
  ['모모치 식당가',x=>x.shops],
  ['해안 다리',x=>x.bridge],
  ['해안 산책로',x=>x.spans[0].x===50&&x.spans[0].z===-434]
 ];
 const footpaths=routes.map(([label,match],i)=>{
  const option=document.createElement('option');
  option.textContent=label;option.value=String(i);$('#footpath').append(option);
  return paths.find(match);
 });
 const labels=east?{shuttle:'공항 셔틀',plane:'여객기'}:city?{train:'신칸센',local:'일반 열차',bus:'시내버스',boat:'나카강 유람선'}:{bus:'해안 버스',boat:'하카타만 요트'};
 let mode='',auto=false,minute=780,condition='clear',clockStep=-1,route,progress=0,look=0,pitch=0,held=0;
 let timer,request,changedAt=0,applied='',lastTag='',music=false,audio,nextBeat=0;
 const rain=new Float32Array(720*6);
 const rainShape=new T.BufferGeometry();
 rainShape.setAttribute('position',new T.BufferAttribute(rain,3));
 const drops=new T.LineSegments(rainShape,new T.LineBasicMaterial({color:0xc3deeb,transparent:true,opacity:.64,depthWrite:false}));
 drops.frustumCulled=false;scene.add(drops);
 const skyMist=new T.FogExp2(0xb6cbd3,.0065);
 function expand(on){
  held=0;
  panel.hidden=!on;open.setAttribute('aria-expanded',String(on));
  if(on)$('#dismiss').focus();else open.focus({preventScroll:true});
 }
 open.onclick=()=>expand(panel.hidden);
 $('#dismiss').onclick=()=>expand(false);
 $('canvas').addEventListener('pointerdown',()=>{if(!panel.hidden)expand(false)});
 function exit(){
  if(!mode)return;
  mode='';held=0;scene.fog=null;
  delete document.body.dataset.foot;
  $('#trip').hidden=$('#walkKeys').hidden=true;
  $('canvas').dataset.ride='';
  wake();
 }
 function start(key){
  manual();expand(false);mode=key;
  $('canvas').dataset.ride=key;
  $('#trip').hidden=false;
  if(key==='foot'){
   const index=Number($('#footpath').value);
   route=footpaths[index];progress=2;look=pitch=0;
   document.body.dataset.foot='';$('#walkKeys').hidden=false;
   name.textContent=routes[index][0]+'  ·  드래그로 둘러보기';
  }else{
   play();name.textContent=labels[key];
  }
  $('#leave').focus({preventScroll:true});wake();
 }
 for(const [key,label] of Object.entries(labels)){
  const b=document.createElement('button');b.textContent=label;b.id='ride-'+key;
  b.onclick=()=>start(key);$('#rides').append(b);
 }
 $('#leave').onclick=()=>{const foot=mode==='foot';exit();if(foot)focus(0)};
 $('#walkIn').onclick=()=>start('foot');
 for(const [id,direction] of [['#ahead',1],['#back',-1]]){
  const b=$(id);
  b.onpointerdown=e=>{held=direction;b.setPointerCapture(e.pointerId);wake()};
  b.onpointercancel=b.onpointerup=b.onlostpointercapture=()=>{held=0};
  b.onclick=()=>{progress+=direction*.75;wake()};
 }
 const keys={ArrowUp:1,ArrowDown:-1,w:1,s:-1,W:1,S:-1};
 window.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!$('dialog').open){
   if(!panel.hidden)expand(false);else if(mode)$('#leave').click();
   return;
  }
  if(mode!=='foot'||!panel.hidden||event.target?.matches('input,select')||$('dialog').open||event.metaKey||event.ctrlKey||event.altKey)return;
  if(Object.hasOwn(keys,event.key)){event.preventDefault();held=keys[event.key];wake()}
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){look+=event.key==='ArrowLeft'?.09:-.09;wake()}
 });
 window.addEventListener('keyup',e=>{if(Object.hasOwn(keys,e.key))held=0});
 window.addEventListener('blur',()=>{held=0});
 function turn(dx,dy){look-=dx*.006;pitch=clamp(pitch-dy*.005,-1.2,1.28)}
 function streetView(dt){
  const {length,loop,spans}=route;
  progress+=dt*held*4;
  progress=loop?(progress+length)%length:clamp(progress,.2,length-.2);
  const at=t=>{
   const dist=loop?(t+length)%length:clamp(t,0,length);
   const s=spans.find(s=>s.start+s.size>=dist)||spans.at(-1);
   const u=(dist-s.start)/s.size;
   return [s.x+s.dx*u,s.z+s.dz*u];
  };
  const [x,z]=at(progress),[a,b]=at(progress-1.8),[c,d]=at(progress+1.8);
  const angle=Math.atan2(c-a,d-b)+look,y=route.y+(route.bridge?height(x,z):0);
  camera.position.set(x,y+1.68,z);camera.aspect=innerWidth/innerHeight;
  camera.fov=innerWidth<620?78:64;camera.updateProjectionMatrix();
  camera.lookAt(x+Math.sin(angle)*Math.cos(pitch),y+1.68+Math.sin(pitch),z+Math.cos(angle)*Math.cos(pitch));
  skyMist.color.set(minute<320||minute>=1170?0x1a2c43:condition==='clear'?0xc6dee9:0x8eabbc);
  skyMist.density=condition==='clear'?.005:.009;
  scene.fog=skyMist;
  return camera;
 }
 function follow(target){
  const p=transit.targets[mode];
  if(!p)return;
  const v=view();
  if(Math.abs(target.z-p.z)>1200||Math.abs(target.x-p.x)>1750){v.x=p.x;v.z=p.z}
  const flight=mode==='plane',rail=mode==='train'||mode==='local';
  const width=(flight?196:rail?157:mode==='boat'?90:68)*Math.max(1,innerWidth/innerHeight*.64);
  Object.assign(target,{x:p.x,y:flight?p.y:rail?15:5+(p.lift||0),z:p.z,width,a:flight?-1.84:rail?-1.2:mode==='boat'?-.95:-.87,p:rail?.91:.79});
  const label=labels[mode]+(flight?(p.waiting?' · 이륙 대기':p.y>3?' · 상승 중':' · 활주 중'):p.held?' · 신호 대기':p.bridge?' · 다리 아래 통과 중':p.waiting?(mode==='boat'?' · 선착장':' · 정차 중'):' · 이동 중');
  if(name.textContent!==label)name.textContent=label;
 }
 function clock(){
  const m=Math.floor(minute);
  if(m===clockStep&&applied===condition)return;
  clockStep=m;
  const stamp=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  slider.value=String(m);$('#dial').textContent=stamp;slider.setAttribute('aria-valuetext',stamp);
  if(auto)open.lastChild.textContent=stamp;
  open.setAttribute('aria-label','도시 체험 · '+stamp);
  const tag=m<320||m>=1170?2:m<410||m>=1020?1:0;
  if(tag!==lastTag||condition!==applied){
   skyAt(tag,condition);lastTag=tag;applied=condition;document.body.dataset.weather=condition;
  }
 }
 function cycle(on){
  auto=on;$('#cycle').setAttribute('aria-pressed',String(auto));
  $('#cycle').textContent=auto?'하루 재생 중':'하루 자동 재생';
  open.lastChild.textContent=auto?$('#dial').textContent:'도시 체험';
 }
 function choose(value){cycle(false);minute=value;clock();wake()}
 slider.oninput=()=>choose(Number(slider.value));
 $('#cycle').onclick=()=>{cycle(!auto);if(auto)play();wake()};
 async function updateWeather(){
  clearTimeout(timer);request?.abort();
  const selection=$('#weather').value,note=$('#weatherNote');
  if(selection!=='live'){
   condition=selection;note.textContent='직접 선택한 날씨입니다.';clock();wake();return;
  }
  note.textContent='일본기상청 자료 확인 중…';
  const control=request=new AbortController();
  const timeout=setTimeout(()=>control.abort(),15000);
  try{
   const response=await fetch('/api/fukuoka/weather',{signal:control.signal});
   if(!response.ok)throw Error('WEATHER');
   const data=await response.json();
   if(request!==control||control.signal.aborted)return;
   if(!['rain','cloud','clear'].includes(data.condition))throw Error('CONDITION');
   condition=data.condition;
   changedAt=Date.now();
   const time=new Date(data.observedAt||data.issuedAt).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Tokyo'});
   note.textContent='일본기상청 · '+time+' '+(data.observedAt?'관측 · 10분 강수량 '+data.rain10m+' mm'+(data.rain10m===0?' · 하늘은 예보 기준':''):'당일 예보 기준')+' · '+({rain:'비',cloud:'흐림',clear:'맑음'})[condition];
  }catch{
   if(request!==control||$('#weather').value!=='live')return;
   condition='clear';note.textContent='날씨를 받지 못해 맑음으로 표시합니다. 10분 뒤 다시 확인합니다.';
  }finally{clearTimeout(timeout)}
  if(request!==control||$('#weather').value!=='live')return;
  clock();wake();
  timer=setTimeout(()=>{if(!document.hidden)updateWeather()},600000);
 }
 $('#weather').onchange=updateWeather;
 window.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&$('#weather').value==='live'&&Date.now()-changedAt>=600000)updateWeather();
 });
 // Drift layered clouds above the pedestrian camera. It stays out of the overhead map.
 const cloudSheet=document.createElement('canvas');
 cloudSheet.width=512;cloudSheet.height=160;
 const ctx=cloudSheet.getContext('2d');
 for(let j=0;j<130;j++){
  const x=256+Math.sin(j*1.3)*179,y=85+Math.cos(j*5)*26;
  ctx.fillStyle='rgba(255,255,255,.065)';
  ctx.beginPath();ctx.ellipse(x,y+Math.abs(x-256)*.125,38+24*Math.sin(j),17+11*Math.cos(j),0,0,2*Math.PI);ctx.fill();
 }
 const cloudMat=new T.SpriteMaterial({map:new T.CanvasTexture(cloudSheet),depthWrite:false,transparent:true,fog:false});
 const clouds=Array.from({length:12},()=>{
  const sprite=new T.Sprite(cloudMat);sprite.scale.set(182,57,1);scene.add(sprite);
  return sprite;
 });
 function weatherFrame(t,light){
  const cloudy=mode==='foot'&&!light;
  cloudMat.opacity=(condition==='clear'?.48:.73)*(minute<320||minute>=1170?.16:1);
  cloudMat.color.set(condition==='rain'?0x9cb2bf:condition==='cloud'?0xdde4e8:0xffffff);
  for(const [i,cloud] of clouds.entries()){
   cloud.visible=cloudy;
   if(!cloudy)continue;
   const angle=2*Math.PI*i/12+t*.003;
   cloud.position.set(camera.position.x+280*Math.cos(angle),57+36*(i%3),camera.position.z+280*Math.sin(angle));
  }
  drops.visible=condition==='rain';
  if(!drops.visible)return;
  const foot=mode==='foot',pos=foot?camera.position:view(),width=foot?40:pos.width;
  const span=width*(foot?1.4:Math.max(1.5,innerHeight/innerWidth*2)),size=foot?1:Math.max(1,width/230);
  const count=light?185:720;
  for(let i=0;i<count;i++){
   const j=i*6;
   rain[j]=pos.x+((i*.754877+t*.065)%1-.5)*span;
   rain[j+1]=pos.y+((i*.6637-t*.62)%1+1)%1*size*26;
   rain[j+2]=pos.z+(i*.56984%1-.5)*span;
   rain[j+3]=rain[j]+size*.23;rain[j+4]=rain[j+1]-size*1.65;rain[j+5]=rain[j+2];
  }
  rainShape.setDrawRange(0,count*2);rainShape.attributes.position.needsUpdate=true;
 }
 if(city){
  const b=document.createElement('button');b.textContent='분수 음악 듣기';b.id='melody';
  b.setAttribute('aria-pressed','false');$('#rides').after(b);
  b.onclick=()=>{
   if(!music){
    if(!window.AudioContext){b.textContent='오디오 미지원';return}
    audio??=new window.AudioContext();audio.resume();
    manual();focus(2);play();expand(false);
   }
   music=!music;b.textContent=music?'분수 음악 끄기':'분수 음악 듣기';b.setAttribute('aria-pressed',String(music));
  };
 }
 function update(dt){
  if(auto){minute=(minute+dt*12)%1440;clock()}
  if(music&&dt&&transit.clock>=nextBeat){
   const k=Math.floor(transit.clock*2);
   nextBeat=(k+1)/2;
   const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
   osc.frequency.value=440*2**([0,3,7,10,12,7,3,-2,0,5,8,12,15,12,7,5][k%16]/12);
   gain.gain.setValueAtTime(.035,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.49);
   osc.connect(gain).connect(audio.destination);osc.start();osc.stop(now+.5);
  }
 }
 return {get mode(){return mode},get walking(){return mode==='foot'},get moving(){return !!held},
  get hour(){return minute/60},get rain(){return condition==='rain'},update,weatherFrame,exit,follow,turn,streetView,choose,clock};
};
