import {extract} from "./import-fukuoka.mjs";
const response=await fetch("https://download.geofabrik.de/asia/japan/kyushu-latest.osm.pbf",{signal:AbortSignal.timeout(150000)});
if(response.ok){
 const map=extract(Buffer.from(await response.arrayBuffer()));
 console.log("FUKcounts",Object.values(map).map(a=>a.length).join(","));
 const serialized=JSON.stringify(map);
 for(let i=0;i<serialized.length;i+=1800)console.log("FUKDATA_"+serialized.slice(i,i+1800));
}
