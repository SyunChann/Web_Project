import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import sharp from "sharp";
import { createHash, webcrypto } from "node:crypto";
import { loadDiscovery } from "./helpers/discovery.mjs";
const source = loadDiscovery("src/lib/imageSource.ts");
const origin = "https://fixture.supabase.co";
const photo = origin + "/storage/v1/object/public/review-thumbnails/owner/photo.jpg";
function compile(path, modules, globals = {}) {
  const exports = {};
  vm.runInNewContext(transpile(path), {
    exports, URL, URLSearchParams, Request, Response, AbortSignal, Buffer, Uint8Array, File, Blob, Map, Set, Number, crypto:webcrypto,
    require:name=>{ if(name==="server-only")return {};if(!(name in modules))throw Error("Unknown "+name);return modules[name]; }, ...globals,
  });
  return exports;
}
import ts from "typescript";
function transpile(path) {return ts.transpileModule(readFileSync(path,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;}
test("이미지 출처는 공개 저장소와 승인한 공식 경로만 허용하며 쿼리 중복을 제거",()=>{
 assert.equal(source.publicImageSource(photo,origin),photo);
 for(const raw of [
  "http://fixture.supabase.co/storage/v1/object/public/drink-photos/owner/a.jpg",
  origin+"/storage/v1/object/sign/profile-photos/owner/avatar.webp?token=secret",
  origin+"/storage/v1/object/public/profile-photos/owner/avatar.webp",
  photo+"?token=secret",photo.replace("fixture.supabase.co","evil.test"),
  "https://www.family.co.jp.evil.test/content/a.jpg","https://localhost/a.jpg","https://127.0.0.1/a.jpg",
  "https://user:pass@www.family.co.jp/content/a.jpg","https://www.family.co.jp:444/content/a.jpg",
  "https://www.family.co.jp/content/a.svg","https://www.family.co.jp/content/%2e%2e/a.jpg",
 ])assert.equal(source.publicImageSource(raw,origin),null,raw);
 assert.equal(source.publicImageSource("https://www.family.co.jp/content/a.jpg?track=1",origin),"https://www.family.co.jp/content/a.jpg");
 assert.equal(source.imageWidth(700),960);assert.equal(source.imageWidth(5000),1920);
});
test("자체 로더는 정적 WebP 사본과 공개 원본 API를 사용하고 GIF·미리보기·프로필은 유지",()=>{
 const loader=compile("src/lib/imageLoader.ts",{
  "@/data/imageVariants.json":{"/library-images/a.jpg":{"384":"/image-variants/a-384.webp"}},
  "@/lib/imageSource":source,
 },{process:{env:{NEXT_PUBLIC_SUPABASE_URL:origin}}}).default;
 assert.equal(loader({src:"/library-images/a.jpg",width:300}),"/image-variants/a-384.webp");
 const optimized=new URL(loader({src:photo,width:600}),"https://site.test");
 assert.equal(optimized.pathname,"/api/images");assert.equal(optimized.searchParams.get("src"),photo);assert.equal(optimized.searchParams.get("w"),"640");
 for(const src of ["blob:preview","data:image/png;base64,abc","/brands/seven.svg","/api/authors/avatar?author_id=owner",photo.replace(".jpg",".gif")])assert.equal(loader({src,width:384}),src);
});
async function fixture() {
 return sharp({create:{width:2400,height:1200,channels:4,background:{r:40,g:120,b:180,alpha:.5}}}).png().toBuffer();
}
function endpoint(bytes, options={}) {
 const requests=[], uploads=[];let originals=0;
 const cacheClient={storage:{from:bucket=>({upload:async(key,body,config)=>{
  uploads.push({bucket,key,body,config});return {error:options.uploadError??null};
 }})}};
 const fetch=async(url,init={})=>{
  requests.push({url:String(url),method:init.method??"GET",signal:init.signal});
  if(init.method==="HEAD")return new Response(null,{status:options.cacheHit?200:404,headers:options.cacheHit?{"Content-Type":"image/webp",...(options.stale?{"Last-Modified":"2020-01-01T00:00:00Z"}:{})}:{}});
  originals++;
  if(options.response)return options.response(url);
  if(options.delay)await options.delay;
  return new Response(bytes,{headers:{"Content-Type":"image/png"}});
 };
 const cache=compile("src/lib/imageVariantCache.ts",{"node:crypto":{createHash},"@supabase/supabase-js":{createClient:()=>cacheClient},"@/lib/imageSource":source},{fetch,process:{env:{NEXT_PUBLIC_SUPABASE_URL:origin,...(options.service?{SUPABASE_SERVICE_ROLE_KEY:"server-only-fixture"}:{})}}});
 const model=compile("src/lib/imageOptimizer.ts",{
  "@/lib/imageVariantCache":cache,
  "node:crypto":{createHash},sharp:options.sharp??sharp,
  "@supabase/supabase-js":{createClient:()=>cacheClient},"@/lib/imageSource":source,
 },{fetch,process:{env:{NEXT_PUBLIC_SUPABASE_URL:origin,...(options.service?{SUPABASE_SERVICE_ROLE_KEY:"server-only-fixture"}:{})}}});
 return {model,requests,uploads,originals:()=>originals};
}
test("자체 서버 최적화는 WebP·비율·투명도를 보존하고 실제 해상도를 제한",async()=>{
 const h=endpoint(await fixture());const response=await h.model.optimizedImageResponse(photo,384);
 assert.equal(response.status,200);assert.equal(response.headers.get("content-type"),"image/webp");
 const result=Buffer.from(await response.arrayBuffer());const meta=await sharp(result).metadata();
 assert.equal(meta.width,384);assert.equal(meta.height,192);assert.equal(meta.hasAlpha,true);
 assert.ok(result.length<(await fixture()).length);assert.match(response.headers.get("cache-control"),/s-maxage=/);
});
test("최적화 사본이 이미 있으면 원본 다운로드와 재압축을 생략",async()=>{
 const h=endpoint(null,{cacheHit:true});const response=await h.model.optimizedImageResponse(photo,640);
 assert.equal(response.status,307);assert.match(response.headers.get("location"),/\/image-variants\/v2\/[a-f0-9]{64}-640.webp$/);
 assert.equal(h.originals(),0);assert.equal(h.requests.length,1);
});
test("서버만 별도 버킷에 사본을 저장하며 중복 업로드는 기존 사본을 재사용",async()=>{
 for(const uploadError of [null,{statusCode:"409"}]){
  const h=endpoint(await fixture(),{service:true,uploadError});
  const response=await h.model.optimizedImageResponse(photo,640);
  assert.equal(response.status,307);assert.equal(h.uploads.length,1);
  assert.equal(h.uploads[0].bucket,"image-variants");assert.equal(h.uploads[0].config.upsert,false);
  assert.equal(h.uploads[0].config.contentType,"image/webp");assert.ok(!response.headers.get("location").includes("server-only"));
 }
});
test("사본 저장 실패 시에도 압축 결과를 제공하고 같은 이미지의 동시 작업은 한 번만 실행",async()=>{
 const h=endpoint(await fixture(),{service:true,uploadError:{statusCode:"503"}});
 const responses=await Promise.all([1,2,3].map(()=>h.model.optimizedImageResponse(photo,640)));
 assert.equal(h.originals(),1);assert.equal(h.uploads.length,1);
 for(const response of responses){assert.equal(response.status,200);assert.ok((await response.arrayBuffer()).byteLength>0);}
});
test("허용하지 않은 출처·너비는 네트워크 호출 없이 거부",async()=>{
 const h=endpoint(await fixture());
 for(const [url,width] of [["https://evil.test/a.jpg",640],[photo,641],[photo,Infinity]])assert.equal((await h.model.optimizedImageResponse(url,width)).status,400);
 assert.equal(h.requests.length,0);
});
test("사설 주소로의 리다이렉트·거짓 MIME·초과 응답은 처리하지 않고 원본으로 복귀",async()=>{
 const bad=[
  ()=>new Response(null,{status:302,headers:{Location:"http://127.0.0.1/private"}}),
  ()=>new Response("html",{headers:{"Content-Type":"text/html"}}),
  ()=>new Response(null,{headers:{"Content-Type":"image/png","Content-Length":String(10*1024*1024+1)}}),
  ()=>new Response("bad",{headers:{"Content-Type":"image/png"}}),
 ];
 for(const response of bad){
  const h=endpoint(null,{response});const result=await h.model.optimizedImageResponse(photo,640);
  assert.equal(result.status,307);assert.equal(result.headers.get("location"),photo);
  assert.equal(h.requests.some(x=>x.url.includes("127.0.0.1")),false);
  assert.equal(h.uploads.length,0);
 }
});
test("청크 응답도 크기 제한을 넘으면 중단",async()=>{
 let cancelled=false;
 const h=endpoint(null,{response:()=>new Response(new ReadableStream({
  start(controller){controller.enqueue(new Uint8Array(10*1024*1024+1));},
  cancel(){cancelled=true;},
 }),{headers:{"Content-Type":"image/png"}})});
 const result=await h.model.optimizedImageResponse(photo,640);assert.equal(result.status,307);assert.equal(cancelled,true);
});
test("애니메이션은 정지 이미지로 바꾸지 않음",async()=>{
 const fake=()=>({metadata:async()=>({width:10,height:10,pages:2,format:"gif"})});
 const h=endpoint(Buffer.from("fixture"),{sharp:fake});
 assert.equal((await h.model.optimizedImageResponse(photo,640)).headers.get("location"),photo);assert.equal(h.uploads.length,0);
});
test("이미지 API는 중복·추가 파라미터를 거부",async()=>{
 const calls=[];const route=compile("src/app/api/images/route.ts",{"@/lib/imageOptimizer":{optimizedImageResponse:async(...args)=>{calls.push(args);return new Response(null,{status:200});}}});
 for(const query of ["src=a&w=640&w=960","src=a&w=640&x=1","w=640"])assert.equal((await route.GET(new Request("https://site.test/api/images?"+query))).status,400);
 assert.equal((await route.GET(new Request("https://site.test/api/images?src=a&w=640"))).status,200);assert.equal(calls.length,1);
});
function browser(options={}) {
 const canvases=[], revoked=[];
 const Image=class{
  naturalWidth=options.width??4000;naturalHeight=options.height??2000;
  set src(_value){if(options.badImage)this.onerror();else this.onload();}
 };
 const document={createElement:()=>{const canvas={width:0,height:0,getContext:()=>options.noCanvas?null:{drawImage(){}},toBlob:callback=>callback(new Blob([new Uint8Array(options.bytes??100)],{type:options.mime??"image/webp"}))};canvases.push(canvas);return canvas;}};
 const api=compile("src/lib/uploadPhoto.ts",{}, {Image,document,URL:{createObjectURL:()=>"blob:fixture",revokeObjectURL:url=>revoked.push(url)}});
 return {api,canvases,revoked};
}
test("모든 대표 사진의 공통 압축은 1200px·WebP로 저장하며 URL을 정리",async()=>{
 const h=browser();const original=new File([new Uint8Array(1000)],"photo.jpg",{type:"image/jpeg",lastModified:123});
 const file=await h.api.prepareUploadPhoto(original,{maxDimension:1200});
 assert.equal(file.type,"image/webp");assert.equal(file.lastModified,123);
 assert.equal(h.canvases[0].width,1200);assert.equal(h.canvases[0].height,600);assert.equal(h.revoked.length,1);
});
test("업로드 GIF·애니메이션 WebP는 유지하고 이미 줄인 WebP는 재압축하지 않음",async()=>{
 const h=browser({width:600,height:300});
 const gif=new File(["GIF"],"a.gif",{type:"image/gif"});assert.equal(await h.api.prepareUploadPhoto(gif),gif);
 const bytes=new Uint8Array(32);bytes.set([86,80,56,88],12);bytes[20]=2;
 const animated=new File([bytes],"a.webp",{type:"image/webp"});assert.equal(await h.api.prepareUploadPhoto(animated),animated);
 const webp=new File([new Uint8Array(32)],"b.webp",{type:"image/webp"});assert.equal(await h.api.prepareUploadPhoto(webp),webp);
 assert.equal(h.canvases.length,0);
});
test("사진 처리 실패 시 업로드하지 않고 객체 URL을 해제",async()=>{
 for(const options of [{badImage:true},{noCanvas:true},{width:10000,height:10000}]){
  const h=browser(options);await assert.rejects(()=>h.api.prepareUploadPhoto(new File(["x"],"a.jpg",{type:"image/jpeg"})));
  assert.equal(h.revoked.length,1);
 }
});
test("최종 Storage 업로드는 공통 압축 결과의 확장자와 MIME을 사용",async()=>{
 const calls=[];const optimized=new File(["small"],"photo.webp",{type:"image/webp"});
 const api=compile("src/lib/thumbnailUpload.ts",{
  "@/lib/uploadPhoto":{prepareUploadPhoto:async(file,options)=>{calls.push(["prepare",options]);return optimized;}},
  "@/lib/supabase/config":{supabaseUrl:origin,supabaseKey:"public-fixture"},
  "@supabase/ssr":{createBrowserClient:()=>({auth:{getUser:async()=>({data:{user:{id:"owner"}},error:null})},storage:{from:()=>({
   upload:async(path,file,options)=>{calls.push(["upload",path,file,options]);return {};},getPublicUrl:path=>({data:{publicUrl:origin+"/"+path}}),
  })}})},
 });
 const data=new FormData();data.set("thumbnail_file",new File(["large"],"original.jpg",{type:"image/jpeg"}));
 await api.uploadFormThumbnail(data);
 assert.match(calls[1][1],/\.webp$/);assert.equal(calls[1][2],optimized);assert.equal(calls[1][3].contentType,"image/webp");assert.equal(data.has("thumbnail_file"),false);
});

test("술 원본 사진을 삭제하면 같은 원본의 모든 크기 사본만 정리",async()=>{
 const removed=[];
 const cache=compile("src/lib/imageVariantCache.ts",{
  "node:crypto":{createHash},"@/lib/imageSource":source,
  "@supabase/supabase-js":{createClient:()=>({storage:{from:()=>({remove:async keys=>{removed.push(...keys);return {};}})}})},
 },{process:{env:{NEXT_PUBLIC_SUPABASE_URL:origin,SUPABASE_SERVICE_ROLE_KEY:"server-fixture"}}});
 await cache.removeDrinkImageVariants(["owner/a.jpg"]);
 assert.equal(removed.length,source.imageWidths.length);
 const expected=origin+"/storage/v1/object/public/drink-photos/owner/a.jpg";
 for(const width of source.imageWidths)assert.ok(removed.includes(cache.imageCacheKey(expected,width)));
 assert.ok(!JSON.stringify(removed).includes("owner/a.jpg"));
});

test("만료한 외부 이미지 사본은 같은 사본 경로만 새로 저장",async()=>{
 const h=endpoint(await fixture(),{cacheHit:true,stale:true,service:true});
 const response=await h.model.optimizedImageResponse(photo,640);
 assert.equal(response.status,307);assert.equal(h.originals(),1);assert.equal(h.uploads[0].config.upsert,true);
 assert.ok(!h.uploads[0].key.includes("review-thumbnails"));
});

test("연속 리다이렉트에도 다운로드 전체 제한 시간을 공유",async()=>{
 const bytes=await fixture();let count=0;
 const h=endpoint(bytes,{response:()=>{
  count++;
  return count<3 ? new Response(null,{status:302,headers:{Location:photo.replace("photo.jpg","step"+count+".jpg")}})
    : new Response(bytes,{headers:{"Content-Type":"image/png"}});
 }});
 assert.equal((await h.model.optimizedImageResponse(photo,640)).status,200);
 const requests=h.requests.filter(x=>x.method==="GET");
 assert.equal(requests.length,3);assert.equal(requests[0].signal,requests[1].signal);assert.equal(requests[1].signal,requests[2].signal);
});
