// Shared wet-surface uniforms and a few close-range puddles, light streaks and sprays.
// Keep effects on existing paving. No render targets or per-lamp shadow maps.
window.createFukuokaRainStreets=function({T,scene,paths,lights,height,upload}){
 const wet={value:0},clock={value:0},obj=new T.Object3D(),color=new T.Color();
 let previousRain=false,wetness=0;
 function surface(material){
  const compile=material.onBeforeCompile,cache=material.customProgramCacheKey.bind(material);
  const key=cache();
  material.onBeforeCompile=shader=>{
   compile.call(material,shader);
   shader.uniforms.streetWet=wet;
   shader.vertexShader='varying vec3 streetWorld; varying float streetTop;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec4 streetPoint=vec4(position,1.);
    #ifdef USE_INSTANCING
     streetPoint=instanceMatrix*streetPoint;
    #endif
    streetWorld=(modelMatrix*streetPoint).xyz;
    streetTop=step(.55,normal.y);
   `);
   shader.fragmentShader='uniform float streetWet; varying vec3 streetWorld; varying float streetTop;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`
     #include <color_fragment>
     float streetNoise=sin(streetWorld.x*.73+sin(streetWorld.z*.61))*sin(streetWorld.z*.42);
     float streetMask=streetWet*streetTop*(.68+.22*streetNoise);
     diffuseColor.rgb*=1.-streetMask*.27;
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=mix(roughnessFactor,.19,streetMask);
    `);
  };
  material.customProgramCacheKey=()=>key+'-wet-ground';
 }
 const outline=[[-.48,-.34],[-.19,-.51],[.17,-.39],[.49,-.22],[.4,.18],[.18,.48],[-.19,.37],[-.45,.13]];
 const vertices=[];
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length];
  vertices.push(0,0,0,a[0],0,a[1],b[0],0,b[1]);
 }
 const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));shape.computeVertexNormals();
 const puddles=new T.InstancedMesh(shape,new T.MeshStandardMaterial({color:0x8daeb8,roughness:.12,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide}),220);
 let count=0;
 for(const [i,p] of paths.entries()){
  if(!p.length||p.bike||p.sheltered||p.y===2.33||p.y>8||p.length<26||count>=220)continue;
  const s=p.spans[Math.floor(p.spans.length/2)],t=.25+(i%5)*.12;
  const x=s.x+s.dx*t,z=s.z+s.dz*t;
  const y=p.y+((p.bridge||p.y===3.89||p.y===3.73)?height(x,z):0)+.027;
  obj.position.set(x,y,z);obj.rotation.set(0,i*2.399,0);
  obj.scale.set(Math.min(1.8,(p.width||2)*.6),1,2.1+i%4*.47);obj.updateMatrix();puddles.setMatrixAt(count++,obj.matrix);
 }
 puddles.count=count;puddles.visible=false;scene.add(puddles);
 // Local light pools reflected across damp paving, clipped to each existing light footprint.
 const streakMap=document.createElement('canvas');streakMap.width=32;streakMap.height=128;
 const ctx=streakMap.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,128);
 gradient.addColorStop(0,'rgba(255,255,255,0)');gradient.addColorStop(.42,'rgba(255,255,255,.8)');gradient.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=gradient;
 for(let i=0;i<6;i++)ctx.fillRect(4+i*4,8+(i%3)*9,1+(i%2),105-(i%3)*8);
 const map=new T.CanvasTexture(streakMap);
 const reflected=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}),lights.length);
 reflected.frustumCulled=false;scene.add(reflected);
 const spray=new T.InstancedMesh(new T.SphereGeometry(.5,5,3),new T.MeshBasicMaterial({color:0xc9e0e8,transparent:true,opacity:.32,depthWrite:false}),320);
 spray.frustumCulled=false;scene.add(spray);
 function frame({rain,dt,time,sky,light,view,range,vehicles,isOpen,hour}){
  if(rain&&!previousRain)wetness=Math.max(wetness,.78);
  previousRain=rain;
  wetness=rain?Math.min(1,wetness+dt*.12):Math.max(0,wetness-dt/85);
  wet.value=wetness;clock.value=time;
  puddles.visible=!light&&wetness>.05;puddles.material.opacity=wetness*.26;
  const near=(x,z)=>Math.abs(x-view.x)<range&&Math.abs(z-view.z)<range;
  reflected.count=spray.count=0;
  if(light||range>900)return;
  if(wetness>.05&&sky>0)for(const l of lights){
   if(!near(l.x,l.z)||!isOpen(l.kind,hour))continue;
   obj.position.set(l.x,l.y+.024,l.z);obj.rotation.set(-Math.PI/2,0,0);
   obj.scale.set(Math.min(l.w*.45,2.5),Math.min(l.d,12),1);obj.updateMatrix();
   reflected.setMatrixAt(reflected.count,obj.matrix);reflected.setColorAt(reflected.count++,color.set(l.shade));
  }
  reflected.material.opacity=wetness*(sky===2?.43:.14);
  if(rain)for(const [i,v] of vehicles.entries())for(const side of [-1,1]){
   for(let k=0;k<3;k++){
    if(spray.count>=320)break;
    const age=(time*3.3+i*.371+k/3)%1;
    const lateral=side*(v.w/2+.15+age*.95),along=-v.length*.3-age*1.2;
    obj.position.set(v.x+Math.cos(v.a)*lateral+Math.sin(v.a)*along,v.y+.1+Math.sin(age*Math.PI)*.55,v.z-Math.sin(v.a)*lateral+Math.cos(v.a)*along);
    obj.rotation.set(0,v.a,0);obj.scale.set(.13+age*.16,.08+age*.12,.28+age*.38);obj.updateMatrix();spray.setMatrixAt(spray.count++,obj.matrix);
   }
  }
  upload(reflected);upload(spray);
 }
 return {surface,frame,get wetness(){return wetness}};
};
