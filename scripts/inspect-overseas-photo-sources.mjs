import fs from "node:fs";
const items=JSON.parse(fs.readFileSync("data/overseas-image-search.json","utf8"));
const known={"gyutan-no-lemon":["https://gyutan-lemon.com/"],"mei":["https://www.hotelmei.com/"],"review-1783836233606":["https://www.kirin.co.jp/experience/factory/fukuoka/restaurant/"],"chinpunkanpun":["https://chinpunkanpun.com/"],"review-1783518419311":["https://www.negishi.co.jp/"],"review-1783518287798":["https://yakiniku-kawakami.com/","https://www.yakiniku-kawakami.com/"],"review-1783518105600":["https://www.yayoiken.com/"],"review-1783502664233":["https://www.hirao-foods.net/"]};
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
