import fs from "node:fs";import crypto from "node:crypto";import sharp from "sharp";
const items=JSON.parse(fs.readFileSync("data/overseas-photo-selection.json","utf8")),out=[],layers=[];
fs.mkdirSync("public/library-images",{recursive:true});
for(const [i,item] of items.entries()){
 const r=await fetch(item.url,{signal:AbortSignal.timeout(20000)});if(!r.ok||!r.headers.get("content-type")?.startsWith("image/"))throw Error("Photo download failed: "+item.id);
 const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length>8e6)throw Error("Photo too large");
 const m=await sharp(bytes).metadata();if(!["jpeg","png","webp"].includes(m.format)||!m.width||!m.height||Math.max(m.width,m.height)<450)throw Error("Photo dimensions: "+item.id);
 const local="/library-images/overseas-"+item.id+"."+(m.format==="jpeg"?"jpg":m.format);
 fs.writeFileSync("public"+local,bytes);
 out.push({...item,local,kind:"official-introduction",width:m.width,height:m.height,bytes:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex")});
 const image=await sharp(bytes).resize(300,210,{fit:"contain",background:"white"}).flatten({background:"white"}).jpeg({quality:80}).toBuffer();
 const label=Buffer.from('<svg width="320" height="30"><rect width="320" height="30" fill="white"/><text x="8" y="18" font-size="12">'+item.id+'</text></svg>');
 layers.push({input:image,left:Math.floor(i/3)*320,top:(i%3)*250},{input:label,left:Math.floor(i/3)*320,top:(i%3)*250+211});
 console.log("SAVED "+JSON.stringify({id:item.id,local,width:m.width,height:m.height}));
}
fs.writeFileSync("data/overseas-restaurant-image-sources.json",JSON.stringify(out,null,2)+"\n");
const sheet=await sharp({create:{width:640,height:750,channels:3,background:"white"}}).composite(layers).jpeg({quality:80}).toBuffer();
console.log("PHOTO_REVIEW "+sheet.toString("base64"));
