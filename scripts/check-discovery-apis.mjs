import { loadDiscovery } from "./helpers/discovery.mjs";
const games=loadDiscovery("src/lib/gameDeals.ts"), weather=loadDiscovery("src/lib/japanWeather.ts");
async function json(url) {
  const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error(`Upstream HTTP ${response.status}`);
  return response.json();
}
let failed=false;
try {
  const deals=games.parseGameDeals(await json("https://www.cheapshark.com/api/1.0/deals?storeID=1&onSale=1&pageSize=24"));
  if(!deals.length)throw Error("No discounted Steam games");
  console.log(`CheapShark: ${deals.length} valid USD Steam deals`);
  const detail=games.parseGameDealDetail(await json(`https://www.cheapshark.com/api/1.0/deals?${new URLSearchParams({id:deals[0].id})}`),deals[0].id);
  if(!detail.deal.title)throw Error("No detail");
  console.log("CheapShark deal detail: valid");
} catch(error) {failed=true;console.error("CheapShark check failed:",error.message);}
for(const city of weather.japanCities) {
  try {
    const raw=await json(`https://www.jma.go.jp/bosai/forecast/data/forecast/${city.office}.json`);
    const forecast=weather.parseJapanForecast(raw,city);
    console.log(`JMA ${city.slug}: ${forecast.days.length} days, ${forecast.days.filter(d=>d.high!==null).length} high temperatures, ${forecast.days.filter(d=>d.low!==null).length} low temperatures`);
    if(Date.now()-Date.parse(forecast.issuedAt)>86400000)throw Error("Forecast is older than 24h");
  } catch(error) {failed=true;console.error(`JMA ${city.slug} check failed:`,error.message);}
}
if(failed)process.exitCode=1;
