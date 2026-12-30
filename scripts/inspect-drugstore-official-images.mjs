const products=[{"id":1,"jan":"4987167007263","name_ko":"로이히츠보코 동전파스","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4987167007263"},{"id":2,"jan":"4987188100325","name_ko":"샤론파스 Ae","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4987188100325"},{"id":5,"jan":"4987300028483","name_ko":"EVE A정","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4987300028483"},{"id":7,"jan":"4987241174454","name_ko":"V로토 프리미엄 안약","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4987241174454"},{"id":8,"jan":"4903301025726","name_ko":"페어아크네 크림 W","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4903301025726"},{"id":9,"jan":"4903301138525","name_ko":"휴족시간","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4903301138525"},{"id":10,"jan":"4550516474568","name_ko":"센카 퍼펙트 휩","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4550516474568"},{"id":11,"jan":"4987241155712","name_ko":"하다라보 고쿠준 히알루론 로션","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4987241155712"},{"id":12,"jan":"4987241168583","name_ko":"멜라노 CC 프리미엄 에센스","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4987241168583"},{"id":13,"jan":"4901301447647","name_ko":"비오레 UV 아쿠아리치 워터리 에센스","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4901301447647"},{"id":16,"jan":"4901301236180","name_ko":"큐렐 윤기 보습 화장수 III","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4901301236180"},{"id":17,"jan":"4903111478064","name_ko":"시루콧토 우루우루 화장솜","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4903111478064"},{"id":18,"jan":"4560401461436","name_ko":"퀄리티퍼스트 더마레이저 슈퍼 VC100 마스크","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4560401461436"},{"id":19,"jan":"4550516493583","name_ko":"피노 프리미엄 터치 헤어마스크","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4550516493583"},{"id":20,"jan":"4973167820193","name_ko":"KATE 립 몬스터","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4973167820193"},{"id":21,"jan":"4901008308661","name_ko":"캔메이크 마시멜로 피니시 파우더","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4901008308661"},{"id":22,"jan":"4939553040972","name_ko":"세잔느 피지 번들거림 방지 베이스 라이트 블루","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4939553040972"},{"id":23,"jan":"4901433036962","name_ko":"히로인메이크 롱앤컬 마스카라 어드밴스드 필름 블랙","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4901433036962"},{"id":24,"jan":"4511413310625","name_ko":"DHC 약용 립크림","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4511413310625"},{"id":25,"jan":"4971710576306","name_ko":"코세 메이크 킵 미스트 EX+","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4971710576306"},{"id":26,"jan":"4901301460547","name_ko":"메구리즘 스팀 아이마스크 무향","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4901301460547"},{"id":27,"jan":"4511413404133","name_ko":"DHC 비타민C","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4511413404133"},{"id":29,"jan":"4987426300227","name_ko":"호빵맨 모기패치","matsukiyo_url":"https://www.matsukiyococokara-online.com/store/catalog/product/view/id/4987426300227"}];

const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function productsIn(value, out=[]) {
  if (!value || typeof value!=="object") return out;
  if ([value["@type"]].flat().includes("Product")) out.push(value);
  for(const child of Object.values(value)) if(child&&typeof child==="object") {
    if(Array.isArray(child))child.forEach(v=>productsIn(v,out));else productsIn(child,out);
  }
  return out;
}
for(const row of products){
  try {
    const input=new URL(row.matsukiyo_url);
    if(input.protocol!=="https:"||input.hostname!=="www.matsukiyococokara-online.com"||!input.pathname.endsWith("/"+row.jan))throw Error("Invalid official product link");
    const res=await fetch(input,{signal:AbortSignal.timeout(15000)});
    const html=await res.text(), linked=[];
    for(const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
      try{linked.push(...productsIn(JSON.parse(match[1])));}catch{}
    }
    const tags=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]);
    const og=tags.find(tag=>/property=["']og:image["']/i.test(tag))?.match(/content=["']([^"']+)["']/i)?.[1];
    const selected=linked.map(p=>({type:p["@type"],gtin13:p.gtin13,gtin:p.gtin,sku:p.sku,name:p.name,image:p.image}));
    console.log("OFFICIAL_PRODUCT_IMAGE="+JSON.stringify({id:row.id,jan:row.jan,name:row.name_ko,status:res.status,url:res.url,products:selected,ogImage:og}));
  }catch(error){console.log("OFFICIAL_PRODUCT_IMAGE="+JSON.stringify({id:row.id,jan:row.jan,error:error.message}));}
  await pause(2100);
}
