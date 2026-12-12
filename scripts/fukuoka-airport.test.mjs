import {extract} from "./import-fukuoka.mjs";
async function overpass(){
 const box="33.567,130.396,33.611,130.465";
 const q=`[out:json][timeout:40];(way["aeroway"~"runway|terminal|taxiway"](${box});way["waterway"="river"](${box});way["highway"~"^(trunk|primary|motorway|secondary)$"](33.568,130.419,33.602,130.46);node["shop"="convenience"](${box});node["amenity"~"^(restaurant|cafe|pub|bar|fast_food)$"](${box});node["railway"="station"](${box}););out geom;`;
 for(const server of ["overpass.osm.jp","overpass.private.coffee","overpass-api.de"]){
  try{
   const r=await fetch("https://"+server+"/api/interpreter?data="+encodeURIComponent(q).replaceAll("(","%28").replaceAll(")","%29"),{signal:AbortSignal.timeout(42000)});
   const raw=await r.text();
   if(!raw.trim().startsWith("{")){console.log("FUKstatus",server,r.status,raw.slice(450,1250));continue}
   const rows=JSON.parse(raw).elements;
   const point=p=>[Math.round((p.lon-130.408)*92800),Math.round((33.59-p.lat)*110920)];
   const map={runway:[],terminal:[],river:[],road:[],shops:[],stations:[],parks:[],taxiway:[]};
   for(const el of rows){
    const t=el.tags||{};
    if(el.type==="way"){
     const type=t.aeroway|| (t.waterway?"river":"road");
     if(!map[type])continue;
     const pts=el.geometry.filter(Boolean).map(point);
     if(pts.length>1)map[type].push([t.ref||t.name||"",pts]);
    }else if(t.railway)map.stations.push([t.name,...point(el)]);
    else{
     const label=t.brand||t.name||"",food=t.cuisine||t.amenity||"";
     const type=t.shop?(/ローソン|lawson/i.test(label)?6:/セブン|7-eleven/i.test(label)?7:/ファミリーマート|familymart/i.test(label)?8:-1):
      /izakaya|bar|pub|居酒屋|酒場/.test(food+label)?0:/ramen|ラーメン|らーめん/.test(food+label)?1:
      /udon|soba|うどん|そば/.test(food+label)?2:/yakitori|焼鳥|焼き鳥/.test(food+label)?3:
      /sushi|寿司|鮨/.test(food+label)?4:/cafe|珈琲/.test(food+label)?5:9;
     if(type>=0)map.shops.push([...point(el),type]);
    }
   }
   if(map.runway.length>=2)return map;
  }catch(e){console.log("FUKstatus",server,e.message)}
 }
}
const controller=new AbortController();
const pbf=fetch("https://download.geofabrik.de/asia/japan/kyushu-latest.osm.pbf",{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(490000)])}).then(async r=>{
 const body=Buffer.from(await r.arrayBuffer());console.log("FUKPBF",r.status,body.length);
 return r.ok?body:null;
}).catch(e=>console.log("FUKPBF",e.message));
try{
 let map=await overpass();
 if(map)controller.abort();
 else {const b=await pbf;if(b)map=extract(b)}
 if(map){
  console.log("FUKcounts",Object.values(map).map(a=>a.length).join(","));
  const serialized=JSON.stringify(map);
  for(let i=0;i<serialized.length;i+=1800)console.log("FUKDATA_"+serialized.slice(i,i+1800));
 }
}catch(e){console.log("FUKERR",e.message)}
