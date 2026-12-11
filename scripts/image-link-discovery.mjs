import fs from "node:fs";
const items=JSON.parse(fs.readFileSync("data/library-image-queries.json","utf8"));
const clean=s=>s.replace(/\\x([0-9a-f]{2})/gi,(_,x)=>String.fromCharCode(parseInt(x,16))).replace(/\\u([0-9a-f]{4})/gi,(_,x)=>String.fromCharCode(parseInt(x,16))).replace(/\\\//g,"/").replace(/&amp;/g,"&");
for(let offset=0;offset<items.length;offset+=4)await Promise.all(items.slice(offset,offset+4).map(async item=>{
 for(const [kind,url]of [["google","https://www.google.com/search?tbm=isch&q="+encodeURIComponent(item.title+" official")],["official",item.source],...(item.alternates||[]).map(url=>["alternate",url])]){
 try{const r=await fetch(url,{signal:AbortSignal.timeout(16000)});let html=clean(await r.text());const urls=[...new Set(Array.from(html.matchAll(/https?:\/\/[^"'<>\\\s]+/g),m=>m[0]))].filter(u=>/\.(?:jpe?g|png|webp|avif)(?:[/?]|$)/i.test(u)&&!/(google|gstatic|facebook|twitter|logo|icon|sprite|favicon|common\/image\/nav)/i.test(u));
 const relatives=[...new Set(Array.from(html.matchAll(/(?:src|data-src)\s*=\s*["']([^"']+)["']/gi),m=>m[1]))].filter(u=>/\.(?:jpe?g|png|webp|avif)(?:[/?]|$)/i.test(u)).map(u=>new URL(u,r.url).href);
 console.log("IMAGE_LINKS "+JSON.stringify({id:item.id,kind,status:r.status,title:html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1],excerpt:kind==="google"?html.replace(/<[^>]+>/g," ").replace(/\s+/g," ").slice(0,600):"",htmlHint:kind!=="google"&&urls.length<4?html.slice(0,6000):undefined,urls:[...new Set([...urls,...relatives])].slice(0,100)}));
 }catch(error){console.log("IMAGE_LINKS "+JSON.stringify({id:item.id,kind,error:error.name}));}
 }
}));
