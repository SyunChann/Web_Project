import fs from "node:fs";
const items=JSON.parse(fs.readFileSync("data/overseas-image-search.json","utf8"));
const known={"mei":["https://mei-fukuoka.com/","https://www.mei-fukuoka.com/"],"chinpunkanpun":["https://chinpun-kanpun.com/","https://chinpunkanpun.owst.jp/"],"review-1783518692981":["https://www.chinza-takibiya.com/","https://chinza-takibiya.com/"],"review-1783518287798":["https://www.kawakami1129.jp/"]};
function decode(t){return t.replace(/&amp;/g,"&").replace(/&quot;/g,'"');}
async function get(url){try{const r=await fetch(url,{signal:AbortSignal.timeout(12000)});const html=decode(await r.text());return{status:r.status,url:r.url,title:html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1],html};}catch(e){return{url,error:e.name,html:""};}}
for(let i=0;i<items.length;i+=3)await Promise.all(items.slice(i,i+3).map(async item=>{
 const urls=[...(known[item.id]||[])];
 const q=item.store_name+" "+item.address+" 公式";
 const bing=await get("https://www.bing.com/search?q="+encodeURIComponent(q));
 const links=[...bing.html.matchAll(/<a[^>]+href=["'](https?:[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m=>({url:m[1],text:m[2].replace(/<[^>]*>/g,"").trim()})).filter(x=>!/bing.com|microsoft.com|google.com|javascript|facebook.com|instagram.com/.test(x.url));
 console.log("SEARCH "+JSON.stringify({id:item.id,status:bing.status,links:links.slice(0,12)}));
 for(const url of urls){const p=await get(url);const images=[...p.html.matchAll(/(?:src|data-src|content)=["']([^"']+\.(?:jpg|jpeg|png|webp)(?:\?[^"']*)?)["']/gi)].map(m=>new URL(m[1],p.url).href).filter(u=>!/logo|icon|banner|bnr|btn_|button|social|spacer|pixel/i.test(u));console.log("SOURCE "+JSON.stringify({id:item.id,url:p.url,status:p.status,title:p.title,images:[...new Set(images)].slice(0,25)}));}
}));
