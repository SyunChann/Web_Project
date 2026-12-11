const sources=[["misaeng","https://www.cjenm.com/en/featured-contents/misaeng/"],["bag","https://www.ikea.com/us/en/p/frakta-shopping-bag-large-blue-17228340/"],["supplement","https://www.centrum.com/products/multivitamins/centrum-adults/"],["pouch","https://www.anker.com/products/a2147"],["rice","http://www.imunseolnongtang.com/"],["soup","http://www.hadongkwan.com/"],["noodle","https://www.mdkj.co.kr/"],["market","http://www.wooraeok.co.kr/"],["tokyo","https://www.tokyostationcity.com/en/"],["naha","https://naminouegu.jp/"],["sake","https://dassai.com/en/"],["makgeolli","https://www.ksdb.co.kr/"],["pale","https://www.asahibeer.com/brands/superdry/"],["fruit","https://www.choya.co.jp/products/"]];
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
