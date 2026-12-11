import fs from "node:fs";
const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if(!base||!key)throw Error("Public Supabase configuration required");
async function request(path,params={},body){
 const url=new URL(base+"/rest/v1/"+path);if(!body)for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);
 const r=await fetch(url,{method:body?"POST":"GET",headers:{apikey:key,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error("Read-only benchmark failed: HTTP "+r.status);
 return r.json();
}
const specs=[["reviews","reviews","reviewSelect"],["merchandise","merchandise_reviews","merchandiseReviewSelect"],["restaurants","restaurant_reviews","restaurantsReviewSelect"],["watchlist","watchlist_items","watchItemSelect"]];
const report={method:"Public Data API, same projections and restaurant scope as the old detail pages; 3 sequential repetitions",tables:[]};
for(const [section,table,constant] of specs){
 const ids=await request(table,{select:table==="restaurant_reviews"?"id,scope":"id",order:"created_at.desc,id.asc"});
 const original=ids.filter(x=>!x.id.startsWith("demo-"));const anchor=original[Math.floor(original.length/2)]||ids[0];if(!anchor)throw Error("Empty content table");
 const fields=fs.readFileSync("src/data/"+section+".ts","utf8").match(new RegExp("const "+constant+'\\s*=\\s*"([^"]+)"'))?.[1];if(!fields)throw Error("Projection missing");
 const params={select:fields,order:"created_at.desc"};
 if(table==="restaurant_reviews"){if(anchor.scope==="overseas")params.scope="eq.overseas";else params.or="(scope.eq.domestic,scope.is.null)";}
 const before=[],after=[];
 for(let i=0;i<3;i++){
  const old=await request(table,params),next=await request("rpc/archive_neighbors_v1",{}, {p_section:section,p_id:anchor.id});
  before.push({rows:old.length,bytes:Buffer.byteLength(JSON.stringify(old))});
  after.push({rows:[next.previous,next.next].filter(Boolean).length,bytes:Buffer.byteLength(JSON.stringify(next))});
 }
 report.tables.push({section,scope:table==="restaurant_reviews"?(anchor.scope??"domestic"):null,before,after});
}
console.log("QUERY_VOLUME_REPORT "+JSON.stringify(report));fs.writeFileSync("optimization-query-volume.json",JSON.stringify(report,null,2));
