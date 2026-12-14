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
  '7-ELEVEN':['7-ELEVEN','',.22,'#fffff4','#177957'],
  YOSHINOYA:['吉野家','YOSHINOYA',.21,'#191919','#fff'],
  SUKIYA:['すき家','SUKIYA',.21,'#bb2029','#fff'],
  MATSUYA:['松屋','MATSUYA',.21,'#ffcb20','#174785'],
  YAYOIKEN:['やよい軒','YAYOIKEN',.21,'#172e46','#fff9e9']
 };
 return (x,y,z,word,tint,angle,width,ratio)=>{
  let [title,sub,aspect,bg,fg]=names[word]||[word,'',.257,tint,'#fff7e2'];
  if(!japanese){
   title=latin[word]||title.replace(/[^A-Za-z0-9 .•-]/g,'').replace(/^[ •]+|[ •]+$/g,'').trim();
   if(!title&&sub){title=sub;sub=''}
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

window.addFukuokaShops=function({city,east,frontages,part,fine,sign,trail,poolLight,clerks,labels,seats,venues=[]}){
 const shops=[
  ['居酒屋  •  IZAKAYA','#832f22'],['博多ラーメン  RAMEN','#3b3636'],
  ['うどん  UDON','#214963'],['焼鳥  YAKITORI','#6d3428'],['寿司  SUSHI','#26594d'],
  ['COFFEE  •  喫茶','#573a2e'],['LAWSON','#196eb0'],['7-ELEVEN','#107450'],['FamilyMart','#1378be'],['定食   TEISHOKU','#5c3434'],
  ['YOSHINOYA','#f68c15'],['SUKIYA','#b31c23'],['MATSUYA','#084ea0'],['YAYOIKEN','#172e46'],
  ['博多もつ鍋  MOTSUNABE','#43332f'],['餃子  GYOZA','#a73420'],['天ぷら  TEMPURA','#224743'],
  ['カレー  CURRY','#975204'],['とんかつ  TONKATSU','#642520']
 ];
 function facade(x,z,side,w,index,y=2){
  const [name,color]=shops[index],market=index>=6&&index<=8,angle=side>0?0:Math.PI;
  const bowls=index>=10&&index<=12,chain=bowls||index===13,pub=index===0,grill=index===3;
  const hours=market?'market':bowls?'gyudon':pub||grill?'pub':index===5?'cafe':'diner';
  const venue={id:venues.length,x,z,y:y+.15,w,side,market,grill,hours};venues.push(venue);
  const firstSeat=seats.length;
  const f=(dx,dy,dz,b,h,d,c,kind='fine')=>part(x+dx,y+dy,z+side*dz,b,h,d,c,0,'box',kind);
  const cream='#f4deba',wood='#976036',frame=market?'#d4dfdf':'#643c28',ink='#253239';
  const palette=['#e2a735','#87543e','#c74932','#58724a','#f1e5ba','#6787a4'];
  f(0,.025,1.56,w,.12,3.1,market?'#d7dbce':chain?'#ded4c2':'#997150');
  f(0,.12,.125,w,4,.25,market?'#a1b0ab':chain?'#d5c2a1':'#70412e');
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
    if(bowls){
     f(dx,2.12,.33,3.2,.95,.11,'#fff5db');
     for(const m of [-1,0,1]){
      f(dx+m,2.36,.4,.57,.43,.07,m?color:'#914128');
      f(dx+m,2.23,.4,.67,.06,.07,ink);
     }
     if(index===12&&k===-side){
      const edge=k*(w*.5-.64);
      f(edge,.16,2.54,.86,1.93,.63,'#e4e1d9');
      f(edge,1.22,2.87,.71,.62,.06,'#b5eaf7',hours);
      f(edge,.8,2.87,.5,.14,.06,ink);
     }
    }else if(grill){
     f(dx,2.86,.96,3.3,.42,1.35,'#5e6364');
     f(dx,3.28,.96,1.4,.19,.73,ink);
    }else for(let row=0;row<(pub?2:1);row++){
     const h=1.86+row*.77;
     f(dx,h,.49,w*.35,.1,.49,wood);
     for(let m=-2;m<=2;m++){
      const shade=palette[(m+2+index)%6];
      f(dx+m*.49,h+.1,.49,.24,.35,.23,shade);
      if(pub){
       f(dx+m*.49,h+.45,.49,.093,.16,.1,shade);
       f(dx+m*.49,h+.15,.614,.173,.17,.026,cream);
      }
     }
    }
    f(dx,.16,1.43,w*.32,.83,.65,wood);
    f(dx,.99,1.52,w*.356,.087,.94,'#deac75');
    for(let m=-1;m<=1;m++){
     const tx=dx+m*1.07;
     f(tx,.16,2.45,.19,.46,.19,ink);
     f(tx,.62,2.45,.56,.13,.51,chain?color:frame);
     if(index===13||index===9||index===18){
      f(tx,1.08,1.52,.88,.047,.62,'#3d2c24');
      f(tx-.19,1.13,1.47,.35,.08,.34,'#ece7da');
      f(tx-.19,1.21,1.47,.28,.074,.21,'#c67938');
      f(tx+.2,1.13,1.39,.22,.19,.22,cream);
      f(tx+.2,1.13,1.66,.21,.16,.21,'#8b3525');
     }else if(grill){
      f(tx,1.08,1.51,.84,.16,.54,ink);
      f(tx,1.24,1.51,.76,.055,.43,'#f07329',hours);
      for(const offset of [-.21,0,.21]){
       f(tx+offset,1.31,1.55,.055,.05,.72,cream);
       f(tx+offset,1.35,1.47,.15,.11,.37,m?'#b2572c':'#d88c40');
      }
     }else if(pub){
      f(tx,1.08,1.56,.47,.078,.37,cream);
      f(tx+.33,1.08,1.41,.16,.31,.16,'#edb039');
      f(tx+.33,1.39,1.41,.18,.06,.18,'#fff5d2');
     }else{
      f(tx,1.08,1.54,.49,.18,.47,cream);
      f(tx,1.26,1.54,.37,.05,.36,bowls?'#93462c':palette[index%6]);
      if(bowls)f(tx+.12,1.31,1.56,.09,.04,.17,'#d33f37');
     }
    }
    f(dx,2.89,2.24,.042,.56,.052,ink);
    f(dx,2.52,2.24,.54,.42,.56,'#ffbb55',hours);
    if(pub||grill)for(let j=0;j<(grill?2:3);j++){
     const lx=k*(w/2-.58-j*.85);
     f(lx,2.17,3.26,.57,.83,.53,grill?'#ffb954':'#e34525',hours);
     for(const h of [2.11,3])f(lx,h,3.26,.38,.08,.38,ink);
     f(lx,3.08,3.26,.04,.49,.04,ink);
    }
    if((chain||pub||grill)&&(Math.abs(Math.round(x+z)+index)%3||k===1))
     seats.push([x+dx+k*1.07,z+side*2.45,y+.75,angle+Math.PI,hours]);
   }
  }
  f(0,3.58,3,w,1.81,.38,color);
  if(market){
   const bands=[['#ffffff','#1862b3','#ffffff'],['#ed7427','#14875e','#d8352b'],['#158e55','#ffffff','#2369af']][index-6];
   bands.forEach((c,i)=>f(0,4.78-i*.581,3.22,w,.56,.12,c));
  }else if(chain){
   const accent=['#ff8911','#fff4d2','#ffcc19','#b79955'][index-10];
   for(const h of [3.58,5.27])f(0,h,3.21,w,.1,.07,accent);
   for(const k of [-1,1]){
    const edge=k*(w/2-.29);
    f(edge,.13,3.17,.49,3.44,.21,index===13?wood:color);
    if(index===13){
     for(let i=1;i<=3;i++)f(edge-k*i*.18,.14,3.17,.078,3.4,.13,wood);
    }else f(edge,2.19,3.31,.3,.89,.09,accent);
   }
   if(index===13)for(let j=-1;j<=1;j++)f(j*.67,2.51,3.17,.634,.96,.06,'#1d3450');
  }else for(let k=-2;k<=2;k++)f(k*.45,2.74,3.17,.424,.65,.06,grill?cream:color);
  for(let i=firstSeat;i<seats.length;i++)seats[i].venue=venue.id;
  if(grill)f(w*.272,3.5,2.7,.34,.8,.34,ink);
  // A cantilevered canopy covers a short waiting strip outside the doorway.
  // Its floor and walkers share the same height, clear of the shop stools.
  f(0,.025,4.12,w*.82,.12,1.9,market?'#d7dbce':'#b9a78e');
  f(0,3.36,4.15,w*.84,.13,2.02,market?'#688b98':color);
  const covered=trail([[x-w*.31,z+side*4.2],[x+w*.31,z+side*4.2]],y+.17,0,2);
  covered.sheltered=true;covered.shopService=true;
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
 // The source encodes unspecified restaurants as 9. Use these sites only,
 // preserving identified cuisines and the three convenience store chains.
 const kinds=[10,11,12,13,3,14,15,16,17,18,2,4,0,1,5,9],chains=kinds.slice(0,4);
 const free=selected.filter(l=>l.index===9);
 const placed=new Map(kinds.map(i=>[i,selected.filter(l=>l.index===i&&i!==9)]));
 const gap=(lot,others)=>others.reduce((d,p)=>Math.min(d,Math.hypot(lot.x-p.x,lot.z-p.z)),Infinity);
 const brands=chains.flatMap(i=>placed.get(i));
 function assign(lot,index){
  lot.index=index;placed.get(index).push(lot);
  if(chains.includes(index))brands.push(lot);
 }
 for(const index of chains){
  if(!free.length||placed.get(index).length)continue;
  const lot=free.reduce((a,b)=>gap(b,brands)>gap(a,brands)?b:a);
  free.splice(free.indexOf(lot),1);assign(lot,index);
 }
 for(const lot of free){
  let best=Infinity,choice=9;
  const chainNextDoor=gap(lot,brands)<165;
  for(const index of kinds){
   const same=placed.get(index),distance=gap(lot,same),chain=chains.includes(index);
   const weight=index===3?1.9:index===9?.58:chain?1.2:1;
   const score=same.length/weight+(distance<240?15:distance<425?3:0)+(chain&&chainNextDoor?5:0);
   if(score<best){choice=index;best=score}
  }
  assign(lot,choice);
 }
 for(const k of [...chains,0,3]){
  const candidates=placed.get(k);
  if(!candidates.length)continue;
  const score=l=>Math.min(400,gap(l,[...destinations.values()]))+l.w;
  destinations.set(k,candidates.reduce((a,b)=>score(b)>score(a)?b:a));
 }
 for(const lot of selected){
  const width=Math.min(lot.w-.45,13);
  if(lot.y>2)part(lot.x,2,lot.z+lot.side*1.56,width,lot.y-2+.035,3.1,'#988f81',0,'box','fine');
  facade(lot.x,lot.z,lot.side,width,lot.index,lot.y??2);
 }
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
