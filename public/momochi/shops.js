// Reuse sign textures and geometry at street level. Landmarks use their own
// lettering, aspect ratio and mounting height instead of a framed label.
window.createFukuokaSigns=function({T,scene,labels}){
 const faces=new Map(),plane=new T.PlaneGeometry();
 const fonts='"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP","Noto Sans JP",sans-serif';
 // Compare glyph pixels because canvas silently substitutes boxes for missing CJK fonts.
 const probe=document.createElement('canvas');
 probe.width=64;probe.height=64;
 const test=probe.getContext('2d',{willReadFrequently:true});
 function glyph(c){
  if(!test.getImageData)return '';
  test.clearRect(0,0,64,64);test.font='44px '+fonts;test.fillText(c,1,50);
  return test.getImageData(0,0,64,64).data.join('');
 }
 const japanese=glyph('駅')!==glyph('博')&&glyph('ラ')!==glyph('メ');
 const latin={
  '博多':'HAKATA','焼鳥':'YAKITORI','屋台':'YATAI','おでん':'ODEN','ラーメン':'RAMEN','餃子':'GYOZA',
  '喫茶':'COFFEE','本屋':'BOOKS','山笠':'YAMAKASA','櫛田神社':'KUSHIDA','福岡市博物館':'FUKUOKA MUSEUM',
  '博多駅':'JR HAKATA','博多阪急':'HAKATA HANKYU','タクシー':'TAXI','バス':'BUS'
 };
 const names={
  '博多駅':['JR  博多駅','HAKATA STATION',.247,'#24434b','#fffdf4'],
  'HAKATA HANKYU':['博多阪急','HAKATA HANKYU',.257,'#493e39','#fff6e8'],
  'KITTE':['KITTE','HAKATA  •  博多',.269,'#f5efe5','#3b3934'],
  'OIOI':['O I O I','HAKATA MARUI',.29,'#fcf9ee','#bd282b'],
  'BUS':['BUS   バス','HAKATA  •  01',.265,'#005a62','#ffffff'],
  'TAXI':['TAXI   タクシー','HAKATA  •  02',.265,'#21493c','#ffffff'],
  'JR   HAKATA':['JR   HAKATA','',.26,'#142229','#ffc461'],
  'LAWSON':['LAWSON','',.23,'#1563ae','#ffffff'],
  'FamilyMart':['FamilyMart','',.22,'#ffffff','#1467ac'],
  '7-ELEVEN':['7-ELEVEN','',.22,'#fffff4','#177957']
 };
 return (x,y,z,word,tint,angle,width,ratio)=>{
  let [title,sub,aspect,bg,fg]=names[word]||[word,'',.257,tint,'#fff7e2'];
  if(!japanese){
   title=latin[word]||title.replace(/[^A-Za-z0-9 .•-]/g,'').replace(/^[ •]+|[ •]+$/g,'').trim();
   if(word==='HAKATA HANKYU'){
    title=word;
    sub='DEPARTMENT STORE';
   }
   if(word==='KITTE')sub='HAKATA';
  }
  const h=ratio||aspect,key=word+'|'+bg+'|'+h;
  let face=faces.get(key);
  if(!face){
   const board=document.createElement('canvas');
   board.width=word==='JR   HAKATA'?256:512;board.height=word==='JR   HAKATA'?80:Math.round(board.width*h);
   const w=board.width,b=board.height,ctx=board.getContext('2d');
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,b);
   ctx.textAlign='center';ctx.fillStyle=fg;
   const font=word==='HAKATA HANKYU'?fonts.replace('sans-serif','serif'):fonts;
   ctx.font='bold '+Math.floor(b*(sub?.55:.68))+'px '+font;
   ctx.fillText(title,w/2,b*(sub?.56:.76),w*.91);
   if(sub){
    ctx.font='bold '+Math.floor(b*.205)+'px sans-serif';
    ctx.fillText(sub,w/2,b*.865,w*.92);
   }
   const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const material=new T.MeshBasicMaterial({map});
   face={map,material,ctx};faces.set(key,face);
  }
  const mesh=new T.Mesh(plane,face.material);
  mesh.scale.set(width,width*h,1);mesh.position.set(x,y,z);mesh.rotation.y=angle;
  labels.push(mesh);scene.add(mesh);
  return {...face,japanese};
 };
};

window.addFukuokaShops=function({city,east,frontages,part,fine,sign,trail,poolLight,clerks,labels}){
 const shops=[
  ['居酒屋  •  IZAKAYA','#832f22'],['博多ラーメン  RAMEN','#3b3636'],
  ['うどん  UDON','#214963'],['焼鳥  YAKITORI','#6d3428'],['寿司  SUSHI','#26594d'],
  ['COFFEE  •  喫茶','#573a2e'],['LAWSON','#196eb0'],['7-ELEVEN','#107450'],['FamilyMart','#1378be'],['食堂   TEISHOKU','#5c3434']
 ];
 function facade(x,z,side,w,index,y=2){
  const [name,color]=shops[index],market=index>=6&&index<=8,angle=side>0?0:Math.PI;
  const hours=market?'market':index===5?'cafe':'diner';
  const f=(dx,dy,dz,b,h,d,c,kind='fine')=>part(x+dx,y+dy,z+side*dz,b,h,d,c,0,'box',kind);
  const cream='#f4deba',wood='#976036',frame=market?'#d4dfdf':'#643c28',ink='#253239';
  const palette=['#e2a735','#87543e','#c74932','#58724a','#f1e5ba','#6787a4'];
  f(0,.025,1.56,w,.12,3.1,market?'#d7dbce':'#997150');
  f(0,.12,.125,w,4,.25,market?'#a1b0ab':'#70412e');
  f(0,3.47,1.62,w,.15,3.25,frame);
  f(0,3.38,1.9,w*.83,.09,.33,cream,hours);
  for(const k of [-1,1]){
   f(k*(w/2-.11),.12,1.57,.2,3.36,3.04,frame);
   f(k*1.14,.12,3.02,.113,3.35,.15,frame);
   f(k*(w/4+.55),.145,3.02,w/2-1.2,.38,.11,frame);
   if(market){
    const dx=k*w*.273;
    for(let j=0;j<3;j++){
     f(dx,.42+j*.65,.82,w*.369,.115,.94,'#dbe0d3');
     for(let m=-3;m<=3;m++)f(dx+m*w*.047,.54+j*.65,.95,.41,.27+(j+m+4)%3*.105,.5,palette[(m+3+2*j+index)%6]);
    }
    f(dx,.145,2.16,w*.285,1,.68,cream);
    f(dx,1.14,2.14,w*.302,.1,.76,'#4a6367');
    f(dx,1.24,2.13,.62,.43,.22,ink);
   }else{
    const dx=k*w*.272;
    f(dx,1.86,.42,w*.35,.1,.49,wood);
    for(let m=-2;m<=2;m++)f(dx+m*.49,1.96,.49,.24,.31+(3+m)%3*.13,.23,palette[(m+2+index)%6]);
    f(dx,.16,1.43,w*.32,.83,.65,wood);
    f(dx,.99,1.52,w*.356,.087,.94,'#deac75');
    for(let m=-1;m<=1;m++){
     f(dx+m*1.07,.18,2.38,.56,.5,.53,frame);
     f(dx+m*1.07,1.08,1.54,.51,.17,.48,cream);
     f(dx+m*1.07,1.25,1.54,.33,.036,.34,palette[index%6]);
    }
    f(dx,2.89,2.24,.042,.56,.052,ink);
    f(dx,2.52,2.24,.54,.42,.56,'#ffbb55',hours);
    f(k*(w/2-.48),2.06,3.3,.49,.71,.51,'#ed6523',hours);
   }
  }
  f(0,3.58,3,w,1.81,.38,color);
  if(market){
   const bands=[['#ffffff','#1862b3','#ffffff'],['#ed7427','#14875e','#d8352b'],['#158e55','#ffffff','#2369af']][index-6];
   bands.forEach((c,i)=>f(0,4.78-i*.581,3.22,w,.56,.12,c));
  }else for(let k=-2;k<=2;k++)f(k*.45,2.74,3.17,.424,.65,.06,color);
  const width=Math.min(w*.83,market?7.3:9.6);
  sign(x,y+4.43,z+side*3.32,name,color,angle,width,1.63/width);
  labels.at(-1).userData.hours=hours;
  poolLight(x,y+.174,z+side*2.8,w,6,market?'#96daff':'#ffad4a',hours);
  clerks.push({x,y:y+.15,z:z+side*.88,angle,hours,side,market});
 }
 const selected=[],destinations=new Map();
 const blocks=new Map();
 for(const lot of frontages){
  if(lot.fixed!==undefined){facade(lot.x,lot.z,lot.side,14,lot.fixed);continue}
  const key=Math.floor(lot.x/128)+','+Math.floor(lot.z/116);
  if(!blocks.has(key))blocks.set(key,[]);
  blocks.get(key).push(lot);
 }
 const source=city?window.hakataShops:[];
 for(const lots of blocks.values()){
  let nearest=Infinity,lot=lots[Math.floor(lots.length/2)],kind=-1;
  for(const candidate of lots){
   if(selected.some(other=>Math.abs(other.x-candidate.x)<66&&Math.abs(other.z-candidate.z)<72))continue;
   const x=candidate.x,z=candidate.z;
   if(candidate.source!==undefined){lot=candidate;kind=candidate.source;break}
   if(kind<0){lot=candidate;kind=(Math.abs(Math.floor(x*11+z*17))%10)}
   for(const [sx,sz,index] of source){
    const distance=(x-sx)**2+(z-sz)**2;
    if(distance<nearest&&distance<100**2){nearest=distance;lot=candidate;kind=index}
   }
  }
  if(kind<0)continue;
  selected.push({...lot,index:kind});
 }
 // Each shortcut picks a real frontage on a different block.
 const anchors=east?[[6,3736,-846],[7,2556,514],[8,1340,302]]:[[6,-870,-337],[7,582,228],[8,234,-386]];
 for(const [index,x,z] of anchors){
  const score=l=>Math.hypot(l.x-x,l.z-z)+(l.index===index?0:420);
  const closest=selected.filter(l=>!l.assigned).sort((a,b)=>score(a)-score(b))[0];
  if(closest){closest.index=index;closest.assigned=true;destinations.set(index,closest)}
 }
 for(const lot of selected)facade(lot.x,lot.z,lot.side,Math.min(lot.w-.45,13),lot.index,lot.y||2);
 if(east)return destinations;
 // A single venue by the promenade, with a pocket park and outdoor seating.
 const [cx,cz]=city?[-188,-121]:[-904,-196];
 part(cx,2,cz-4,86,.26,31,'#dad6ca');
 part(cx,2.26,cz-6,15,8.8,12,'#baa68d');
 part(cx,11.06,cz-6,15.7,.48,12.6,'#54585c');
 for(let j=-1;j<=1;j++)fine(cx+j*4.1,8.22,cz+.05,3.22,1.87,.15,'#456173');
 facade(cx,cz,1,14.85,city?0:5,2.26);
 for(const sign of [-1,1]){
  part(cx+sign*25,2.26,cz-9,28,.38,13,'#91b365');
  for(const pos of [15,25,35]){
   const x=cx+sign*pos;
   part(x,2.64,cz-10,.76,4.2,.76,'#876148');
   part(x,5.69,cz-10,7,6.3,7,'#598856',0,'leaf');
   fine(x,2.27,cz-.61,3,.69,.89,'#835738');
  }
 }
 trail([[cx-40,cz+6],[cx+40,cz+6]],2.33,5,12).shops=true;
 return destinations;
};
