import { getJapanObservation } from "@/data/japanObservation";
import { getJapanWeather } from "@/data/discovery";
import { japanDate } from "@/lib/japanWeather";

export async function GET() {
  const [observation, forecast] = await Promise.all([
    getJapanObservation("fukuoka"),
    getJapanWeather("fukuoka"),
  ]);
  const today = forecast.state === "ready"
    ? forecast.data.days.find(day => day.date === japanDate())
    : null;
  const rain = observation?.rain10m;
  const code = today?.code?.[0];
  // A dry ten-minute observation overrides a rainy daily forecast.
  const condition = rain != null && rain > 0 ? "rain"
    : rain == null && code === "3" ? "rain"
    : code === "1" ? "clear"
    : code ? "cloud" : null;
  if (!condition) return Response.json({ condition: null }, {
    status: 503, headers: { "Cache-Control": "no-store" },
  });
  return Response.json({
    condition,
    observedAt: rain != null ? observation?.observedAt : null,
    rain10m: rain ?? null,
    issuedAt: code && forecast.state === "ready" ? forecast.data.issuedAt : null,
  }, { headers: { "Cache-Control": "public, max-age=120, s-maxage=300" } });
}
