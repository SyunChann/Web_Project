// Join only footpaths that physically meet at the same level. Roads are never
// crossed by proximity. Disconnected sidewalks retain their local walkers.
window.createFukuokaJourneys=function(paths,{area,naka,shops}){
 const edges=[],nodes=[],lookup=new Map(),cache=new Map();
 const eligible=paths.filter(p=>!p.bike&&!p.shrine&&!p.sheltered&&!p.shops&&p.y!==2.33&&p.length>18);
 for(const path of eligible)for(const span of path.spans){
  edges.push({...span,path,cuts:[0,1]});
 }
 for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){
  const a=edges[i],b=edges[j];
  if(Math.abs(a.path.y-b.path.y)>.08)continue;
  if(Math.max(a.x,a.x+a.dx)+.03<Math.min(b.x,b.x+b.dx)||Math.max(b.x,b.x+b.dx)+.03<Math.min(a.x,a.x+a.dx)||
     Math.max(a.z,a.z+a.dz)+.03<Math.min(b.z,b.z+b.dz)||Math.max(b.z,b.z+b.dz)+.03<Math.min(a.z,a.z+a.dz))continue;
  const cross=a.dx*b.dz-a.dz*b.dx;
  if(Math.abs(cross)<.001)continue;
  const dx=b.x-a.x,dz=b.z-a.z,t=(dx*b.dz-dz*b.dx)/cross,u=(dx*a.dz-dz*a.dx)/cross;
  if(t>=0&&t<=1&&u>=0&&u<=1){a.cuts.push(t);b.cuts.push(u)}
 }
 function node(x,z,y){
  const key=[x,z,y].map(v=>Math.round(v*50)).join(',');
  if(!lookup.has(key)){lookup.set(key,nodes.length);nodes.push({x,z,y,links:[]})}
  return lookup.get(key);
 }
 for(const e of edges){
  const cuts=[...new Set(e.cuts)].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
   const a=node(e.x+e.dx*cuts[i-1],e.z+e.dz*cuts[i-1],e.path.y);
   const b=node(e.x+e.dx*cuts[i],e.z+e.dz*cuts[i],e.path.y);
   if(a===b)continue;
   const length=(cuts[i]-cuts[i-1])*e.size;
   nodes[a].links.push({to:b,length,path:e.path});
   nodes[b].links.push({to:a,length,path:e.path});
  }
 }
 const venues=[...shops.values()];
 function routes(start,purpose){
  const key=start+'/'+purpose;
  if(cache.has(key))return cache.get(key);
  const distances=new Map([[start,0]]),previous=new Map(),open=[start],done=new Set();
  while(open.length){
   open.sort((a,b)=>distances.get(b)-distances.get(a));
   const u=open.pop();if(done.has(u))continue;done.add(u);
   if(distances.get(u)>650)continue;
   for(const e of nodes[u].links){
    const d=distances.get(u)+e.length;
    if(d>650||d>=(distances.get(e.to)??Infinity))continue;
    distances.set(e.to,d);previous.set(e.to,{node:u,path:e.path});open.push(e.to);
   }
  }
  const scored=[...distances].filter(([,d])=>d>35).map(([i,d])=>{
   const n=nodes[i],style=window.fukuokaNeighborhood(area,n.x,n.z,naka);
   const nearest=venues.reduce((v,s)=>Math.min(v,Math.hypot(n.x-s.x,n.z-s.z)),9999);
   const attract=purpose==='lunch'||purpose==='errand'?Math.max(0,160-nearest):
    purpose==='commute'?(style==='office'||style==='hotel'?100:0):Math.max(0,80-Math.abs(n.x-naka(n.z)-70));
   return {i,score:d*.13+attract};
  }).sort((a,b)=>b.score-a.score).slice(0,5);
  const result=scored.map(({i})=>{
   const chain=[];let u=i;
   while(u!==start){const p=previous.get(u);chain.push({a:nodes[p.node],b:nodes[u],path:p.path});u=p.node}
   let length=0;
   const spans=chain.reverse().map(e=>{const size=Math.hypot(e.b.x-e.a.x,e.b.z-e.a.z),s={x:e.a.x,z:e.a.z,dx:e.b.x-e.a.x,dz:e.b.z-e.a.z,size,start:length,path:e.path};length+=size;return s});
   return {spans,length};
  });
  cache.set(key,result);return result;
 }
 return (path,id)=>{
  if(!eligible.includes(path)||id%4!==0)return null;
  const first=path.spans[0],start=lookup.get([first.x,first.z,path.y].map(v=>Math.round(v*50)).join(','));
  const purpose=['commute','lunch','tourist','errand'][Math.floor(id/4)%4];
  const options=routes(start,purpose),route=options[id%Math.max(1,options.length)];
  if(!route)return null;
  const pace=purpose==='commute'?1.58:purpose==='tourist'?1.07:1.28;
  const travel=route.length/pace,rest=purpose==='lunch'?22:purpose==='tourist'?9:16,period=travel*2+rest+11;
  return (time,hour)=>{
   const active=purpose==='commute'?hour>=7&&hour<10||hour>=17&&hour<20:
    purpose==='lunch'?hour>=11&&hour<14:purpose==='tourist'?hour>=9&&hour<20:hour>=7&&hour<23;
   if(!active)return {hidden:true,purpose};
   const t=(time+id*19.137)%period;
   if(t>travel*2+rest)return {hidden:true,purpose};
   const waiting=t>=travel&&t<travel+rest,back=t>=travel+rest;
   const distance=waiting?route.length:back?route.length-(t-travel-rest)*pace:t*pace;
   const s=route.spans.find(s=>s.start+s.size>=distance-.001)||route.spans.at(-1);
   const f=Math.max(0,Math.min(1,(distance-s.start)/s.size)),dir=back?-1:1;
   return {x:s.x+s.dx*f,z:s.z+s.dz*f,a:Math.atan2(s.dx,s.dz)+(back?Math.PI:0),
    path:s.path,dir,waiting,purpose,distance};
  };
 };
};
