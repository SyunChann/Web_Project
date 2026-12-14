// Staggered visits use the central doorway and the existing counter/stool positions.
window.createFukuokaShopLife=function(venues){
 const people=[],smoke=[],items=[];
 function mix(a,b,t){return a+(b-a)*Math.max(0,Math.min(1,t))}
 function point(v,x,z){return {x:v.x+x,z:v.z+v.side*z}}
 function person(v,id,x,z,role,walking=false,sitting=false,face=0){
  const p=point(v,x,z);
  people.push({...p,id:60000+v.id*12+id,y:v.y+(sitting?.17:0),a:Math.atan2(Math.sin(face),v.side*Math.cos(face)),role,walking,sitting,covered:true});
 }
 function customer(v,id,t,market){
  const w=v.w*.32,seat=(v.w*.272-1.07)*(id?-1:1);
  let x=0,z=4.2,role='customer',walking=true,sitting=false,face=0;
  if(market){
   const delayed=id===1,serving=!delayed||t>=36;
   if(delayed){
    if(t<5||t>=70)return;
    if(t<13){x=mix(w,.67,(t-5)/8);z=4.45}
    else if(t<34){x=.67;z=4.45;walking=false}
    else if(t<36){x=mix(.67,0,(t-34)/2);z=mix(4.45,4.2,(t-34)/2)}
    else{t-=28}
   }
   if(serving){
    if(t<0||t>=42)return;
    if(t<8)x=mix(w,0,t/8);
    else if(t<11)z=mix(4.2,2.86,(t-8)/3);
    else if(t<14){x=mix(0,v.w*.273,(t-11)/3);z=2.86}
    else if(t<23){x=v.w*.273;z=2.86;role='pay';walking=false;face=Math.PI}
    else if(t<26){x=mix(v.w*.273,0,(t-23)/3);z=2.86;role='shopper'}
    else if(t<34){z=mix(2.86,4.73,(t-26)/8);role='shopper'}
    else{x=mix(0,-w,(t-34)/8);z=4.73;role='shopper'}
   }
  }else{
   if(t<0||t>=74)return;
   if(t<8)x=mix(w,0,t/8);
   else if(t<10)z=mix(4.2,2.45,(t-8)/2);
   else if(t<14){x=mix(0,seat,(t-10)/4);z=2.45}
   else if(t<58){x=seat;z=2.45;role='eat';walking=false;sitting=true;face=Math.PI}
   else if(t<62){x=mix(seat,0,(t-58)/4);z=2.45}
   else if(t<66){z=mix(2.45,4.73,(t-62)/4);face=0}
   else{x=mix(0,-w,(t-66)/8);z=4.73}
  }
  // Direction follows the current stage, with a steady pose while waiting.
  if(walking){
   if(market&&role==='shopper'&&t>=34||!market&&t>=66)face=-Math.PI/2;
   else if(t<8)face=-Math.PI/2;
   else if(!market&&t>=10&&t<14)face=Math.sign(seat)*Math.PI/2;
   else if(market&&t>=11&&t<14)face=Math.PI/2;
   else if(!market&&t>=58&&t<62)face=-Math.sign(seat)*Math.PI/2;
   else if(market&&t>=23&&t<26)face=-Math.PI/2;
   else if(market&&t<11||!market&&t<10)face=Math.PI;
  }
  person(v,id,x,z,role,walking,sitting,face);
  if(role==='pay'){
   const p=point(v,v.w*.273+.18,2.14);
   items.push({...p,y:v.y+1.12,w:.26,h:.25,d:.25,color:'#dbc192'});
  }
 }
 function step(time,hour,near,isOpen){
  people.length=smoke.length=items.length=0;
  for(const v of venues){
   if(!near(v.x,v.z))continue;
   const open=isOpen(v.hours,hour),pre=!open&&isOpen(v.hours,(hour+.25)%24),closing=!open&&isOpen(v.hours,(hour+23.65)%24);
   if(!open&&!pre&&!closing)continue;
   const delivery=(time+v.id*37)%181,delivering=open&&delivery>=102&&delivery<130;
   let sx=v.w*.272,sz=v.market?1.5:.93,role=v.market?'cashier':'cook',face=0;
   if(pre){sx=0;sz=2.2;role='prepare'}
   else if(closing){sx=Math.sin(time*.35+v.id)*.6;sz=2.2;role='clean'}
   else if(v.market&&(time+v.id*11)%83<18){role='stock';face=Math.PI}
   else if(delivering){
    const u=delivery-102;
    if(u<6){sx=mix(v.w*.272,0,u/6)}
    else if(u<10){sx=0;sz=mix(v.market?1.5:.93,3.45,(u-6)/4)}
    else if(u<18){sx=0;sz=3.45;role='handoff'}
    else if(u<22){sx=0;sz=mix(3.45,v.market?1.5:.93,(u-18)/4)}
    else sx=mix(0,v.w*.272,(u-22)/6);
   }
   person(v,9,sx,sz,role,delivering&&!['handoff'].includes(role),false,face);
   if(!open)continue;
   const period=v.market?100+v.id%3*7:140+v.id%4*9,age=(time+v.id*19.31)%period;
   customer(v,0,age,v.market);
   customer(v,1,v.market?age:(age+36)%period,v.market);
   if(delivering){
    const t=delivery-102,w=v.w*.34;
    const x=t<8?mix(w,.85,t/8):t<18?.85:mix(.85,w,(t-18)/10);
    person(v,8,x,4.2,'delivery',t<8||t>=18,false,t<8?-Math.PI/2:t>=18?Math.PI/2:Math.PI);
   }
   if(v.grill)for(let i=0;i<3;i++){
    const t=(time*.32+i/3+v.id*.13)%1,p=point(v,v.w*.272+Math.sin(time*.7+i)*.18,2.7+t*.2);
    smoke.push({...p,y:v.y+4.12+t*1.8,size:.2+t*.48});
   }
  }
  return {people,smoke,items};
 }
 return {step};
};
