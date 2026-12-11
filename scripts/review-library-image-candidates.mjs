import fs from "node:fs";import sharp from "sharp";
const items=JSON.parse(fs.readFileSync("data/library-image-review-candidates.json","utf8"));
const decode=s=>s.replace(/&amp;/g,"&").replace(/\\u002[fF]/g,"/").replace(/\\\//g,"/");
const results=[],thumbs=new Map();
async function html(url){const r=await fetch(url,{signal:AbortSignal.timeout(15000)});return {text:await r.text(),url:r.url,status:r.status};}
for(let offset=0;offset<items.length;offset+=3)await Promise.all(items.slice(offset,offset+3).map(async item=>{
 const urls=[...item.urls];
 if(!urls.length){
 try{const page=await html(item.source),text=decode(page.text);const links=[...text.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)].map(m=>({href:new URL(m[1],page.url).href,text:m[2].replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim()})).filter(x=>x.href.startsWith("http"));
 console.log("PAGE_LINKS "+JSON.stringify({id:item.id,links:links.filter(x=>/product|about|brand|menu|mak|막걸리|생|本|스토리|소개|커피|매장|매실|CHОYA|제품|상품|bonjuk|brand/i.test(x.text+" "+x.href)).slice(0,45)}));
 console.log("RAW_IMAGES "+JSON.stringify({id:item.id,urls:[...text.matchAll(/(?:src|data-src|content)=["\']([^"\']+\.(?:jpg|jpeg|png|webp)(?:\?[^"\']*)?)["\']/gi)].map(m=>new URL(m[1],page.url).href).filter(u=>!(/logo|icon|social|sprite|header|footer|common\/|mark-|banner_|top1/i).test(u)).slice(0,60)}));
 const relative=[...text.matchAll(/["'(]((?:\/|\.\/|\.\.\/)[^"'<>\s)]+\.(?:jpg|jpeg|png|webp)(?:\?[^"'<>\s)]*)?)/gi)].map(m=>new URL(m[1],page.url).href).filter(u=>!/logo|icon|sprite|header|footer|menu\/|common\/|bg_search/i.test(u));
 const jsRoutes=[...text.matchAll(/location\.href\s*=\s*["']([^"']+)["']/g)].map(m=>new URL(m[1],page.url).href);
 const follow=[...jsRoutes,...links.filter(x=>/^(about|about us|메뉴 소개|본죽|제품소개|생막걸리)$/i.test(x.text)).map(x=>x.href)].slice(0,2);
 for(const pageUrl of follow){try{const child=await html(pageUrl);const imageUrls=[...child.text.matchAll(/(?:src|data-src)=["']([^"']+\.(?:jpg|jpeg|png|webp)(?:\?[^"']*)?)["']/gi)].map(m=>new URL(m[1],child.url).href).filter(u=>!/logo|icon|sprite|header|footer|common\/|menu\//i.test(u));relative.push(...imageUrls);console.log("FOLLOW_PAGE "+JSON.stringify({id:item.id,url:child.url,images:imageUrls.slice(0,30)}));}catch{}}
 const images=[...text.matchAll(/(?:src|data-src|content)=["\']([^"\']+\.(?:jpg|jpeg|png|webp)(?:\?[^"\']*)?)["\']/gi)].map(m=>new URL(m[1],page.url).href).filter(u=>!(/logo|icon|social|sprite|header|footer|common\/|mark-|top1/i).test(u)); urls.push(...new Set([...images,...relative].slice(0,12)));
 }catch(error){console.log("PAGE_LINKS "+JSON.stringify({id:item.id,error:error.name}));}
 }
 const candidates=(await Promise.all([...new Set(urls)].slice(0,12).map(async url=>{try{const r=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!r.ok||!r.headers.get("content-type")?.startsWith("image/"))return null;const bytes=Buffer.from(await r.arrayBuffer());const meta=await sharp(bytes).metadata();if(!meta.width||!meta.height||Math.max(meta.width,meta.height)<450)return null;const thumbnail=await sharp(bytes,{animated:false}).resize(196,174,{fit:"contain",background:"white"}).flatten({background:"white"}).jpeg({quality:72}).toBuffer();return {url:r.url,width:meta.width,height:meta.height,bytes:bytes.length,format:meta.format,thumbnail};}catch{return null;}}))).filter(Boolean).slice(0,4);
 candidates.forEach((c,i)=>thumbs.set(item.id+":"+i,c.thumbnail));
 const entry={...item,candidates:candidates.map(({thumbnail,...c})=>c)};results.push(entry);console.log("CANDIDATES "+JSON.stringify(entry));
}));
results.sort((a,b)=>items.findIndex(x=>x.id===a.id)-items.findIndex(x=>x.id===b.id));
for(let group=0;group<results.length;group+=4){const batch=results.slice(group,group+4),width=880,height=batch.length*218,layers=[];batch.forEach((item,row)=>item.candidates.forEach((c,index)=>{const text=item.id.replace("demo-20261211-","").replace("d2026121-1000-4000-8000-","drink-")+" ["+index+"]";const svg=Buffer.from('<svg width="220" height="40"><rect width="220" height="40" fill="white"/><text x="5" y="14" font-size="11">'+text+'</text><text x="5" y="30" font-size="9">'+c.width+'x'+c.height+'</text></svg>');layers.push({input:thumbs.get(item.id+":"+index),left:index*220+12,top:row*218},{input:svg,left:index*220,top:row*218+175});}));const bytes=await sharp({create:{width,height,channels:3,background:"white"}}).composite(layers).jpeg({quality:72}).toBuffer();console.log("REVIEW_SHEET "+JSON.stringify({group:group/4,ids:batch.map(x=>x.id),data:bytes.toString("base64")}));}
