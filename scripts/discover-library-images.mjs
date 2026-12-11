import fs from "node:fs";
import sharp from "sharp";
const items=JSON.parse(fs.readFileSync("data/library-image-queries.json","utf8"));
const clean=value=>value.replace(/\\u003d/g,"=").replace(/\\u0026/g,"&").replace(/\\\//g,"/").replace(/&amp;/g,"&").replace(/&#39;/g,"'").replace(/&quot;/g,'"');
const isImage=url=>/^https?:\/\//.test(url)&&!/(?:google|gstatic|googleusercontent|youtube|schema\.org|w3\.org|facebook|twitter|doubleclick|gravatar)/i.test(new URL(url).hostname)&&!/\.(?:js|css|html?|json|xml|woff2?)(?:\?|$)/i.test(url)&&!/(?:logo|icon|sprite|favicon|avatar|banner-ad|tracking|pixel)/i.test(url);
async function read(url){const response=await fetch(url,{signal:AbortSignal.timeout(16000),headers:{"User-Agent":"Mozilla/5.0 (compatible; SyunArchive/1.0; +https://syun-archive.vercel.app)"}});if(!response.ok)throw Error("HTTP "+response.status);return {response,text:await response.text()};}
function pageImages(html,base){
 const values=[];
 for(const tag of html.match(/<(?:meta|img|source)\b[^>]*>/gi)||[]){
  const patterns=tag.startsWith("<meta")?[/content\s*=\s*["']([^"']+)["']/i]:[/(?:data-src|src)\s*=\s*["']([^"']+)["']/i,/srcset\s*=\s*["']([^"']+)["']/i];
  if(tag.startsWith("<meta")&&!/og:image|twitter:image/i.test(tag))continue;
  for(const pattern of patterns){const value=tag.match(pattern)?.[1];if(value)for(const entry of value.split(/,\s*/)){try{values.push(new URL(clean(entry.split(/\s+/)[0]),base).href);}catch{}}}
 }
 for(const found of html.matchAll(/https?:\\?\/\\?\/[^"'<>\\\s]+/g)){const value=clean(found[0]);if(/\.(?:jpg|jpeg|png|webp)(?:\?|$)/i.test(value))values.push(value);}
 return [...new Set(values)].filter(isImage);
}
const results=[];const thumbs=new Map();
for(let offset=0;offset<items.length;offset+=2){
 await Promise.all(items.slice(offset,offset+2).map(async item=>{
  const query=item.title+(item.table==="drink_posts"?" bottle official":item.table==="reviews"||item.table==="watchlist_items"?" official poster":" official");
  const googleUrl="https://www.google.com/search?tbm=isch&q="+encodeURIComponent(query);
  const [g,p]=await Promise.allSettled([read(googleUrl),read(item.source)]);
  const google=g.status==="fulfilled"?pageImages(g.value.text,googleUrl):[];
  const official=p.status==="fulfilled"?pageImages(p.value.text,p.value.response.url):[];
  const preferredOfficial=official.filter(url=>!/(?:sns|ogp_image|common\/ogp|company|share\/systemmng)/i.test(url));
  const candidates=[...new Set([...preferredOfficial.slice(0,3),...google.slice(0,5),...official.slice(0,2)])].slice(0,8);
  const checked=await Promise.all(candidates.map(async url=>{
   try{
    const r=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{"User-Agent":"Mozilla/5.0 (compatible; SyunArchive/1.0; +https://syun-archive.vercel.app)"}});
    if(!r.ok||!r.headers.get("content-type")?.startsWith("image/"))return null;
    const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length>8*1024*1024)return null;
    const meta=await sharp(bytes).metadata();if(!["jpeg","png","webp","avif","gif"].includes(meta.format)||!meta.width||!meta.height||Math.max(meta.width,meta.height)<450||Math.min(meta.width,meta.height)<160)return null;
    const thumbnail=await sharp(bytes,{animated:false}).resize(196,174,{fit:"contain",background:"white"}).flatten({background:"white"}).jpeg({quality:70}).toBuffer();
    return {url:r.url,width:meta.width,height:meta.height,bytes:bytes.length,format:meta.format,official:official.includes(url),thumbnail};
   }catch{return null;}
  }));
  const valid=checked.filter(Boolean).slice(0,4);
  const entry={...item,googleStatus:g.status==="fulfilled"?g.value.response.status:String(g.reason),googleCandidates:google.length,officialCandidates:official.length,candidates:valid.map(({thumbnail,...x})=>x)};
  results.push(entry);valid.forEach((image,i)=>thumbs.set(item.id+":"+i,image.thumbnail));console.log("IMAGES "+JSON.stringify(entry));
 }));
}
results.sort((a,b)=>items.findIndex(x=>x.id===a.id)-items.findIndex(x=>x.id===b.id));
for(let group=0;group<results.length;group+=4){
 const batch=results.slice(group,group+4),width=880,height=batch.length*218;
 const layers=[];
 batch.forEach((item,row)=>item.candidates.forEach((candidate,index)=>{
   const text=item.id.replace("demo-20261211-","").replace("d2026121-1000-4000-8000-","drink-")+" ["+index+"]";
   const svg=Buffer.from('<svg width="220" height="40"><rect width="220" height="40" fill="white"/><text x="5" y="14" font-size="11" fill="black">'+text+'</text><text x="5" y="30" font-size="9" fill="#555">'+candidate.width+'x'+candidate.height+' '+new URL(candidate.url).hostname.slice(0,28)+'</text></svg>');
   layers.push({input:thumbs.get(item.id+":"+index),left:index*220+12,top:row*218},{input:svg,left:index*220,top:row*218+175});
 }));
 const sheet=await sharp({create:{width,height,channels:3,background:"white"}}).composite(layers).jpeg({quality:72}).toBuffer();
 console.log("SHEET "+JSON.stringify({group:group/4,ids:batch.map(x=>x.id),data:sheet.toString("base64")}));
}
