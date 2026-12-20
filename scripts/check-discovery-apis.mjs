import { loadDiscovery } from "./helpers/discovery.mjs";
const games=loadDiscovery("src/lib/gameDeals.ts"), weather=loadDiscovery("src/lib/japanWeather.ts");
async function json(url) {
  let lastError;
  for(let attempt=0;attempt<3;attempt++){
    try{
      const response=await fetch(url,{headers:{Accept:"application/json","User-Agent":"SyunArchive/1.0 (+https://syun-archive.vercel.app)"},signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error(`Upstream HTTP ${response.status}: ${(await response.text()).slice(0,300)}`);
      return await response.json();
    }catch(error){
      lastError=error;
      if(attempt<2)await new Promise(resolve=>setTimeout(resolve,2000*(attempt+1)));
    }
  }
  throw lastError;
}
const observation=loadDiscovery("src/lib/japanObservation.ts",{"@/lib/japanWeather":weather});
let failed=false;
try {
  const deals=games.parseGameDeals(await json("https://www.cheapshark.com/api/1.0/deals?storeID=1&onSale=1&pageSize=60&pageNumber=0"));
  if(deals.length<=24)throw Error("Expanded Steam page did not return more than 24 valid deals");
  const second=games.parseGameDeals(await json("https://www.cheapshark.com/api/1.0/deals?storeID=1&onSale=1&pageSize=60&pageNumber=1"));
  if(!second.some(deal=>!deals.some(first=>first.id===deal.id)))throw Error("Pagination did not return additional deals");
  console.log(`CheapShark page 2: ${second.length} valid deals; additional page verified`);
  console.log(`CheapShark: ${deals.length} valid USD Steam deals`);
  const detail=games.parseGameDealDetail(await json(`https://www.cheapshark.com/api/1.0/deals?${new URLSearchParams({id:deals[0].id})}`),deals[0].id);
  if(!detail.deal.title)throw Error("No detail");
  console.log("CheapShark deal detail: valid");
} catch(error) {failed=true;console.error("CheapShark check failed:",error.message);
}
for(const city of weather.japanCities) {
  try {
    const raw=await json(`https://www.jma.go.jp/bosai/forecast/data/forecast/${city.office}.json`);
    const forecast=weather.parseJapanForecast(raw,city);
    if(forecast.days.length<6)console.log(`JMA ${city.slug} weekly areas: ${JSON.stringify(raw[1]?.timeSeries?.map(s=>s.areas?.map(a=>({code:a.area?.code,name:a.area?.name,fields:Object.keys(a).filter(k=>k!=="area")}))))}`);
    console.log(`JMA ${city.slug}: ${forecast.days.length} days, ${forecast.days.filter(d=>d.high!==null).length} high temperatures, ${forecast.days.filter(d=>d.low!==null).length} low temperatures`);
    if(forecast.days.length<6)throw Error("Weekly forecast area did not match");
    if(Date.now()-Date.parse(forecast.issuedAt)>86400000)throw Error("Forecast is older than 24h");
  } catch(error) {failed=true;console.error(`JMA ${city.slug} check failed:`,error.message);}
}
if(failed)process.exitCode=1;

try {
  const response=await fetch("https://www.jma.go.jp/bosai/amedas/data/latest_time.txt",{signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error("Observation clock unavailable");
  const bucket=observation.observationBucket((await response.text()).trim());
  if(!bucket)console.log("AMeDAS: no current-day fresh observation yet; UI shows unavailable");
  else for(const city of weather.japanCities){
    const value=observation.parseJapanObservation(await json(`https://www.jma.go.jp/bosai/amedas/data/point/${city.station}/${bucket}.json`),city);
    console.log(`AMeDAS ${city.slug}: low=${value.low}, high=${value.high}, observed=${value.observedAt}`);
  }
} catch(error){console.error("AMeDAS check failed:",error.message);process.exitCode=1;}
