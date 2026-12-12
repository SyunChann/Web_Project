import {extract} from "./import-fukuoka.mjs";
for(const url of ["https://davidmegginson.github.io/ourairports-data/runways.csv","https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/runways.csv","https://api.openstreetmap.org/api/0.6/map?bbox=130.432,33.577,130.459,33.603","https://download.geofabrik.de/asia/japan/kyushu-latest.osm.pbf","https://download.bbbike.org/osm/bbbike/Fukuoka/Fukuoka.osm.pbf"]){
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
  console.log("FUKsource",url,response.status,response.headers.get("content-length"),response.headers.get("content-type"));
  if(url.endsWith(".csv")&&response.ok)console.log((await response.text()).split("\n").filter(l=>l.includes('RJFF')));
  else if(url.includes("api.openstreetmap")&&response.ok){
   const xml=await response.text(),nodes=new Map();
   for(const [,id,lat,lon] of xml.matchAll(/<node [^>]*?id="(\d+)"[^>]*?lat="([.\d]+)"[^>]*?lon="([.\d]+)"/g))nodes.set(id,[lat,lon]);
   for(const m of xml.matchAll(/<way [^>]*>([\s\S]*?)<\/way>/g)){
    if(m[1].includes('v="runway"'))console.log("FUKway",[...m[1].matchAll(/nd ref="(\d+)"/g)].map(k=>nodes.get(k[1])).slice(0,16));
   }
  }else await response.body?.cancel();
 }catch(e){console.log("FUKsource",e.message)}
}
try{
 const data=await extract();
 const serialized=JSON.stringify(data);
 for(let i=0;i<serialized.length;i+=1900)console.log("FUKDATA_"+serialized.slice(i,i+1900));
}catch(e){console.error(e.message)}
