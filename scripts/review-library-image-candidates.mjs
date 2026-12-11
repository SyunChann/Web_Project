
import fs from "node:fs";import sharp from "sharp";
const items=JSON.parse(fs.readFileSync("data/library-image-review-candidates.json","utf8")),results=[],thumbs=new Map();
const decode=s=>s.replace(/&amp;|&quot;|&#39;/g,x=>({"&amp;":"&","&quot;":'"',"&#39;":"'"}[x]));
async function page(url){try{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});return{url:r.url,status:r.status,text:decode(await r.text())};}catch{return{url,status:0,text:""};}}
for(const item of items){
 const pages=[await page(item.source)], urls=[];
 if(item.id.endsWith("bag")){
 const searches=[
 "https://sik.search.blue.cdtapps.com/us/en/search-result-page?"+new URLSearchParams({q:"frakta","max-num-filters":"8"}),
 "https://www.ikea.com/us/en/search/?q=frakta",
 "https://commons.wikimedia.org/w/api.php?"+new URLSearchParams({action:"query",generator:"search",gsrsearch:"Frakta bag",gsrnamespace:"6",gsrlimit:"20",prop:"imageinfo",iiprop:"url",format:"json"}),
 "https://www.ikea.com/gb/en/p/frakta-carrier-bag-large-blue-17228340/"
 ];
 for(const u of searches){const p=await page(u);pages.push(p);console.log("EXTRA_PAGE "+JSON.stringify({id:item.id,url:p.url,status:p.status,excerpt:p.text.slice(0,300)}));const found=[...p.text.matchAll(/https?:[^"'< >\\]+\.(?:jpg|jpeg|png|webp)(?:\?[^"'<> ]*)?/gi)].map(x=>x[0]);urls.push(...found);console.log("EXTRA_IMAGES "+JSON.stringify({id:item.id,page:p.url,urls:found.slice(0,30)}));}
 }
 if(item.id.endsWith("market")){
 const links=[...pages[0].text.matchAll(/href=["']([^"']+)["']/gi)].map(m=>new URL(m[1],item.source).href).filter(u=>/menu/i.test(u)&&u.startsWith("https://www.isaac-toast.co.kr"));
 console.log("MENU_PAGES "+JSON.stringify({id:item.id,links:[...new Set(links)]}));for(const u of [...new Set(links)].slice(0,3))pages.push(await page(u));
 }
 if(item.id.endsWith("bag")||item.id.endsWith("soup")){
 const q=item.id.endsWith("bag")?"IKEA FRAKTA blue bag":"하동관 곰탕";
 const bing=await page("https://www.bing.com/images/search?q="+encodeURIComponent(q));
 const found=[...bing.text.matchAll(/"murl"\s*:\s*"([^"]+)"/g)].map(m=>m[1].replace(/\\u002f/gi,"/"));
 console.log("SEARCH_IMAGES "+JSON.stringify({id:item.id,status:bing.status,urls:found.slice(0,12)}));urls.push(...found.slice(0,8));
 const commons=await page("https://commons.wikimedia.org/w/api.php?"+new URLSearchParams({action:"query",generator:"search",gsrsearch:item.id.endsWith("bag")?"file:Frakta":"file:Hadongkwan",gsrnamespace:"6",gsrlimit:"4",prop:"imageinfo",iiprop:"url",format:"json"}));
 try{for(const x of Object.values(JSON.parse(commons.text).query?.pages||{})){const ii=x.imageinfo?.[0];if(ii?.url){urls.push(ii.url);console.log("COMMONS "+JSON.stringify({id:item.id,url:ii.url,source:ii.descriptionurl}));}}}catch{}
 }
 for(const p of pages){const cssImgs=[...p.text.matchAll(/(?:url\(["']?|["'])([^"'<>()\s]+\.(?:jpg|jpeg|png|webp)(?:\?[^"'<>()\s]*)?)/gi)].map(m=>{try{return new URL(m[1],p.url).href}catch{return null}}).filter(Boolean).filter(u=>/product|frakta|prd|goods|upload|item|bbs\/product/i.test(u));console.log("CSS_IMAGES "+JSON.stringify({id:item.id,page:p.url,urls:[...new Set(cssImgs)].slice(0,50)}));urls.unshift(...cssImgs);const imgs=[...p.text.matchAll(/(?:src|data-src|content)=["']([^"']+\.(?:jpg|jpeg|png|webp)(?:\?[^"']*)?)["']/gi)].map(m=>new URL(m[1],p.url).href).filter(u=>!/logo|icon|social|sprite|header|footer|common\/|mark-|\/menu\/|top\d|op_2|blank|button|btn_|banner|_on\./i.test(u));console.log("RAW_IMAGES "+JSON.stringify({id:item.id,page:p.url,urls:imgs.slice(0,100)}));urls.push(...imgs);}
 const candidates=(await Promise.all([...new Set(urls)].slice(0,50).map(async url=>{try{const r=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!r.ok||!r.headers.get("content-type")?.startsWith("image/"))return null;const bytes=Buffer.from(await r.arrayBuffer());const meta=await sharp(bytes).metadata();if(!meta.width||!meta.height||Math.max(meta.width,meta.height)<450||bytes.length>8e6)return null;const thumbnail=await sharp(bytes).resize(196,174,{fit:"contain",background:"white"}).flatten({background:"white"}).jpeg({quality:70}).toBuffer();return{url:r.url,width:meta.width,height:meta.height,bytes:bytes.length,format:meta.format,thumbnail};}catch{return null;}}))).filter(Boolean).slice(0,8);
 candidates.forEach((c,i)=>thumbs.set(item.id+":"+i,c.thumbnail));const entry={...item,candidates:candidates.map(({thumbnail,...c})=>c)};results.push(entry);console.log("CANDIDATES "+JSON.stringify(entry));
}
for(const item of results){const width=880,height=436,layers=[];item.candidates.forEach((c,index)=>{const col=index%4,row=Math.floor(index/4);const label=item.id.slice(-10)+" ["+index+"]";const svg=Buffer.from('<svg width="220" height="40"><rect width="220" height="40" fill="white"/><text x="5" y="15" font-size="12">'+label+'</text><text x="5" y="30" font-size="10">'+c.width+'x'+c.height+'</text></svg>');layers.push({input:thumbs.get(item.id+":"+index),left:col*220+12,top:row*218},{input:svg,left:col*220,top:row*218+175});});const bytes=await sharp({create:{width,height,channels:3,background:"white"}}).composite(layers).jpeg({quality:70}).toBuffer();console.log("REVIEW_SHEET "+JSON.stringify({ids:[item.id],data:bytes.toString("base64")}));}
