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

window.addFukuokaShops=function({city,frontages,part,fine,glow,sign,trail,naka}){
 const shops=[
  ['居酒屋  •  IZAKAYA','#832f22'],['博多ラーメン  RAMEN','#3b3636'],
  ['うどん  UDON','#214963'],['焼鳥  YAKITORI','#6d3428'],['寿司  SUSHI','#26594d'],
  ['COFFEE  •  喫茶','#573a2e'],['LAWSON','#196eb0'],['7-ELEVEN','#107450'],['FamilyMart','#1378be']
 ];
 function facade(x,z,side,w,index,y=2){
  const [name,color]=shops[index],market=index>=6,angle=side>0?0:Math.PI;
  const f=(dx,dy,dz,b,h,d,c)=>fine(x+dx,y+dy,z+side*dz,b,h,d,c);
  // Recessed storefront with a separate fascia, timber mullions and a canopy.
  f(0,.06,.18,w,5,.33,market?'#e4e2d6':'#654634');
  f(0,.25,.38,w-.46,3.18,.12,market?'#78939b':'#463a31');
  for(let j=-4;j<=4;j++){
   f(j*(w-.47)/8,.19,.5,.12,3.28,.15,market?'#d1dada':'#a87a4d');
   if(j<4&&Math.abs(j+.5)>1)glow(x+(j+.5)*(w-.47)/8,y+.87,z+side*.47,(w-.47)/8-.19,1.77,.05,market?'#d1ede4':'#e4af6d');
  }
  f(0,.18,.51,2.12,2.72,.12,'#29383a');f(0,.21,.61,.085,2.74,.09,'#e1d0ac');
  f(0,3.1,.84,w,.2,1.34,market?'#d2e0dc':'#343334');
  f(0,3.35,.46,w,1.79,.44,color);
  if(market){
   const bands=[['#ffffff','#1862b3','#ffffff'],['#ed7427','#14875e','#d8352b'],['#158e55','#ffffff','#2369af']][index-6];
   bands.forEach((c,i)=>f(0,4.53-i*.57,.72,w,.55,.12,c));
  }else{
   for(let k=-2;k<=2;k++)f(k*.55,2.34,1.04,.515,.76,.07,color);
   for(const d of [-1,1]){
    const dx=d*(w/2-.64);
    f(dx,2.83,1,.44,.17,.47,'#472a26');
    glow(x+dx,y+1.88,z+side,.62,.93,.62,'#f88038');
    f(dx,1.77,1,.48,.14,.48,'#472a26');
   }
   f(-w*.26,.04,1.11,w*.26,.54,.45,'#64412e');
   f(-w*.26,.55,1.11,w*.25,.45,.43,'#568459');
  }
  const width=Math.min(w*.83,market?7.3:9.6);
  sign(x,y+4.21,z+side*.83,name,color,angle,width,1.63/width);
 }
 const used=[];
 let count=0;
 for(const lot of frontages){
  if(used.some(a=>Math.abs(a.x-lot.x)<56&&Math.abs(a.z-lot.z)<53))continue;
  if(Math.abs(lot.x)%41>15)continue;
  used.push(lot);
  facade(lot.x,lot.z,lot.side,Math.min(lot.w-.45,13),count++%shops.length);
 }
 // Dedicated low-rise restaurants with a continuous footpath facing the river / sea.
 const row=city?[-188,-121]:[-904,-196];
 const [cx,cz]=row;
 part(cx,2,cz-4,86,.26,31,'#dad6ca');
 const menus=city?[4,3,0,1,2,8]:[1,5,0,3,6,7];
 for(const [i,index] of menus.entries()){
  const x=cx+(i-2.5)*13.9;
  const h=7.3+(i%3)*2.6;
  part(x,2.26,cz-6,13,h,12,i%2?'#b6a38b':'#dbccb4');
  part(x,2.26+h,cz-6,13.57,.48,12.6,'#54585c');
  for(let y=8.12;y<h+1;y+=2.81)for(const j of [-1,0,1]){
   fine(x+j*3.8,y,cz+.05,3,1.72,.14,'#456173');
   fine(x+j*3.8,y,cz+.15,.08,1.72,.1,'#b9c4c6');
  }
  facade(x,cz,1,12.96,index,2.26);
 }
 trail([[cx-40,cz+4],[cx+40,cz+4]],2.33,5,12).shops=true;
 if(city){
  // Small illuminated blade signs face the embankment and sit clear of the footway.
  for(let k=0;k<7;k++){
   const z=-278+k*19,x=naka(z)+62;
   const [name,c]=shops[k];
   fine(x,2,z,.18,5,.18,'#3d4342');
   fine(x,6,z,.36,1.83,8.4,c);
   for(const side of [-1,1])sign(x+side*.24,6.92,z,name,c,side*Math.PI/2,8.25,.21);
  }
 }
};
