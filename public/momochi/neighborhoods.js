// Building details stay inside existing lots. District styles are illustrative.
window.fukuokaNeighborhood=function(area,x,z,naka){
 if(area==='airport')return x<1800&&Math.abs(z)<850?'hotel':x>3650?'residential':'mixed';
 if(area!=='city')return z<80?'coastal':'residential';
 if(x>410)return 'hotel';
 if(z>300)return 'residential';
 if(x>naka(z)+65&&x<42)return 'nightlife';
 return x< -350?'office':'mixed';
};
window.detailFukuokaBuilding=function({part,x,z,w,d,h,style,turn=0}){
 const hash=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1;
 if(hash<.28)return;
 const ink='#40535b',metal='#adb7b4',cream='#eee6d7';
 const put=(a,y,b,sw,sh,sd,c)=>part(x+Math.cos(turn)*a+Math.sin(turn)*b,y,z-Math.sin(turn)*a+Math.cos(turn)*b,sw,sh,sd,c,turn,'box','fine');
 const face=d/2-.18,levels=Math.min(8,Math.floor((h-3)/3.9));
 if(style==='office'){
  for(let i=1;i<=levels;i++){
   const y=2.3+i*3.9;
   put(0,y,face,w*.84,2.5,.16,'#456e7e');
   for(const a of [-.28,0,.28])put(a*w,y,face+.06,.14,2.5,.14,metal);
   put(0,y-.18,d/2-.8,w*.87,.19,1.25,cream);
  }
  put(0,2.1,face-1,w*.4,4.4,.18,ink);
  put(0,6.4,face-1,w*.58,.24,1.8,metal);
 }else if(style==='hotel'){
  for(let i=1;i<=levels;i++)for(const a of [-.28,0,.28]){
   put(w*a,2.3+i*3.9,face,w*.13,2.15,.16,'#4b6572');
   put(w*a,2.3+i*3.9,face+.06,.12,2.15,.1,cream);
  }
  put(0,2.1,face-.8,w*.42,3.5,.15,ink);
  put(0,5.6,face-1,w*.64,.36,2,hash>.65?'#365565':'#775144');
 }else if(style==='nightlife'){
  for(let i=1;i<=Math.min(4,levels);i++){
   put(0,2.3+i*3.9,face,w*.78,2.3,.17,'#614c41');
   for(let a=-.3;a<.4;a+=.1)put(a*w,2.3+i*3.9,face+.06,.16,2.3,.15,'#a4917a');
  }
  put(-w*.36,2.2,face-.7,.35,Math.min(12,h-1),.35,ink);
  put(w*.36,2.2,face-.7,.35,Math.min(12,h-1),.35,ink);
 }else{
  // Recessed balconies have a floor, parapet and open top. They never obstruct a sidewalk.
  for(let i=1;i<=Math.min(5,levels);i++){
   const y=2.1+i*3.9;
   put(0,y,face-1.6,w*.72,2.55,.17,'#657a7c');
   put(0,y-.16,face-.88,w*.81,.19,1.65,cream);
   put(0,y+.12,face-.08,w*.81,.96,.16,style==='coastal'?'#b4c8cb':'#b9b3a6');
   for(const a of [-.39,.39])put(w*a,y,face-.8,.16,2.7,1.6,cream);
   put(w*.29,y+.28,face-.83,.87,.67,.55,metal);
   put(w*.29,y+.32,face-.54,.58,.41,.05,ink);
  }
  put(-w*.43,2.1,face-.15,.16,Math.min(h-.2,14),.16,'#6f7a77');
  if(h<14&&w>11&&d>12){
   put(-w*.25,2.06,face-1.9,w*.32,.1,3,'#909690');
   for(const a of [-.4,-.1])put(w*a,2.17,face-1.9,.1,.04,2.7,cream);
   put(w*.3,2.15,face-.8,w*.27,.75,1,'#706a60');
  }
 }
};
