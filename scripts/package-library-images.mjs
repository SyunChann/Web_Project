import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
const items=JSON.parse(fs.readFileSync("data/library-image-selection.json","utf8"));
const root="public/library-images";
fs.mkdirSync(root,{recursive:true});
const mapping={},provenance=[];
for(const item of items){
 const url=new URL(item.url);
 if(url.protocol!=="https:"||url.username||url.password)throw Error("Invalid source URL");
 const response=await fetch(url,{signal:AbortSignal.timeout(20000),headers:{"User-Agent":"Mozilla/5.0 (compatible; SyunArchive/1.0; +https://syun-archive.vercel.app)"}});
 if(!response.ok||!response.headers.get("content-type")?.startsWith("image/"))throw Error("Image download failed: "+item.id+" HTTP "+response.status);
 const bytes=Buffer.from(await response.arrayBuffer());
 if(bytes.length>8*1024*1024)throw Error("Image too large: "+item.id);
 const meta=await sharp(bytes).metadata();
 if(!["jpeg","png","webp","avif","gif"].includes(meta.format)||!meta.width||!meta.height||Math.max(meta.width,meta.height)<450)throw Error("Unsupported or undersized image: "+item.id);
 if(item.id==="demo-20261211-bag"){const preview=await sharp(bytes).resize(400,400,{fit:"contain",background:"white"}).flatten({background:"white"}).jpeg({quality:80}).toBuffer();console.log("BAG_PREVIEW "+preview.toString("base64"));}
 const ext=meta.format==="jpeg"?"jpg":meta.format;
 const basename=item.id+"."+ext;
 if(!/^[a-z0-9-]+\.(jpg|png|webp|avif|gif)$/.test(basename))throw Error("Invalid destination");
 fs.writeFileSync(path.join(root,basename),bytes);
 const local="/library-images/"+basename;
 for(const id of item.ids)mapping[id]=local;
 provenance.push({...item,downloadedFrom:response.url,local,width:meta.width,height:meta.height,bytes:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex")});
 console.log("PACKAGED "+JSON.stringify({id:item.id,local,width:meta.width,height:meta.height,bytes:bytes.length}));
}
fs.writeFileSync("src/data/libraryImages.json",JSON.stringify(mapping,null,2)+"\n");
fs.writeFileSync("data/library-image-sources.json",JSON.stringify(provenance,null,2)+"\n");
console.log("Packaged "+items.length+" images for "+Object.keys(mapping).length+" records; original image bytes preserved.");
