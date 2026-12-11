const sources=[["bag","https://www.ikea.com/jp/en/p/frakta-carrier-bag-large-blue-17228340/"],["rice","https://www.bonif.co.kr/"],["noodle","https://www.phomein.com/"],["market","https://www.isaac-toast.co.kr/"],["pale","https://www.asahibeer.co.jp/products/beer/superdry/"]];
function clean(s){return s.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();}
for(let batch=0;batch<sources.length;batch+=4){
 await Promise.all(sources.slice(batch,batch+4).map(async([id,url])=>{
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(18000),headers:{"User-Agent":"SyunArchive/1.0 (+https://syun-archive.vercel.app)",Accept:"text/html,application/json"}});
  const html=await r.text();
  const title=clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]??"");
  const metas=[...html.matchAll(/<meta\b[^>]*>/gi)].map(x=>x[0]);
  const content=(name)=>metas.find(tag=>tag.includes(name))?.match(/content\s*=\s*["']([^"']+)["']/i)?.[1]??"";
  if(url.includes("api/appdetails")){
   const data=Object.values(JSON.parse(html))[0]?.data;
   console.log("SOURCE "+JSON.stringify({id,status:r.status,url:r.url,name:data?.name,description:clean(data?.short_description??""),developers:data?.developers,release:data?.release_date,image:data?.header_image}));
  }else console.log("SOURCE "+JSON.stringify({id,status:r.status,url:r.url,title,description:content("og:description")||content('name="description"'),image:content("og:image"),excerpt:clean(html.replace(/<script[\s\S]*?<\/script>/gi," ").replace(/<style[\s\S]*?<\/style>/gi," ")).slice(0,1800)}));
 }catch(error){console.log("SOURCE "+JSON.stringify({id,error:error.name,url}));}
 }));
}
