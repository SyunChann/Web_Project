export const japanCities = [
  { slug: "tokyo", name: "도쿄", office: "130000", area: "130010", weeklyArea: "130010", station: "44132", region: "도쿄 지방" },
  { slug: "osaka", name: "오사카", office: "270000", area: "270000", weeklyArea: "270000", station: "62078", region: "오사카부" },
  { slug: "fukuoka", name: "후쿠오카", office: "400000", area: "400010", weeklyArea: "400000", station: "82182", region: "후쿠오카 지방" },
  { slug: "sapporo", name: "삿포로", office: "016000", area: "016010", weeklyArea: "016000", station: "14163", region: "이시카리 지방" },
  { slug: "naha", name: "오키나와", office: "471000", area: "471010", weeklyArea: "471000", station: "91197", region: "나하·본섬 중남부" },
] as const;
export type JapanCity = typeof japanCities[number];
export type WeatherDay = { date: string; code: string | null; description: string | null; low: number | null; high: number | null; rain: number | null; reliability: string | null };
export type JapanForecast = { city: JapanCity; issuedAt: string; days: WeatherDay[] };
const record = (v: unknown): Record<string, unknown> | null => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : null;
function numeric(v: unknown, min: number, max: number) {
  if (typeof v !== "string" && typeof v !== "number" || String(v).trim() === "") return null;
  const n = Number(v); return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
export function japanDate(value: string | number = Date.now()) {
  const n = typeof value === "number" ? value : Date.parse(value);
  return Number.isFinite(n) ? new Date(n + 9 * 3600000).toISOString().slice(0, 10) : "";
}
export function findJapanCity(slug: string) { return japanCities.find(city => city.slug === slug) ?? null; }
const weatherLabels: Record<string, string> = {
  "100":"맑음","101":"맑고 가끔 구름","102":"맑고 가끔 비","104":"맑고 가끔 눈",
  "110":"맑다가 흐림","111":"맑다가 밤에 흐림","112":"맑다가 비","113":"맑다가 오후에 비","114":"맑다가 밤에 비",
  "115":"맑다가 눈","116":"맑다가 오후에 눈","117":"맑다가 밤에 눈",
  "200":"흐림","201":"흐리고 가끔 맑음","202":"흐리고 가끔 비","203":"흐리고 때때로 비",
  "204":"흐리고 가끔 눈","205":"흐리고 때때로 눈","210":"흐리다가 맑음","211":"흐리다가 밤에 맑음",
  "212":"흐리다가 비","213":"흐리다가 오후에 비","214":"흐리다가 밤에 비","215":"흐리다가 눈","216":"흐리다가 오후에 눈","217":"흐리다가 밤에 눈",
  "300":"비","301":"비가 오고 가끔 맑음","302":"비가 오고 때때로 그침","303":"비와 눈","308":"강한 비",
  "311":"비가 온 뒤 맑음","313":"비가 온 뒤 흐림","314":"비가 온 뒤 눈",
  "400":"눈","401":"눈이 오고 가끔 맑음","402":"눈이 오고 때때로 그침","403":"눈과 비","406":"강한 눈",
  "411":"눈이 온 뒤 맑음","413":"눈이 온 뒤 흐림","414":"눈이 온 뒤 비",
};
export function weatherLabel(code: string | null) { return code ? weatherLabels[code] ?? "상세 예보 확인" : "날씨 정보 없음"; }
export function weatherKind(code: string | null) {
  if (!code) return "unknown";
  return code.startsWith("4") ? "snow" : code.startsWith("3") ? "rain" : code === "100" ? "sun" : code.startsWith("1") ? "mixed" : "cloud";
}
export function parseJapanForecast(value: unknown, city: JapanCity, now = Date.now()): JapanForecast {
  if (!Array.isArray(value) || !value.length) throw Error("INVALID_WEATHER");
  const first = record(value[0]), issued = first?.reportDatetime;
  if (typeof issued !== "string" || !Number.isFinite(Date.parse(issued)) || Date.parse(issued) > now + 3600000) throw Error("INVALID_WEATHER_TIME");
  const days = new Map<string, WeatherDay>();
  const shortTemps = new Map<string, { hour: number; value: number }[]>();
  const today = japanDate(now);
  for (const payload of value.slice(0, 3)) {
    const series = record(payload)?.timeSeries;
    if (!Array.isArray(series)) continue;
    for (const rawSeries of series) {
      const s = record(rawSeries);
      if (!Array.isArray(s?.timeDefines) || !Array.isArray(s.areas)) continue;
      for (const rawArea of s.areas) {
        const a = record(rawArea), meta = record(a?.area);
        const weatherArea = meta?.code === city.area || meta?.code === city.weeklyArea, temperatureArea = meta?.code === city.station;
        if (!a || !weatherArea && !temperatureArea) continue;
        for (let i = 0; i < s.timeDefines.length; i++) {
          const time = s.timeDefines[i];
          const date = typeof time === "string" ? japanDate(time) : "";
          if (!date || date < today || date > japanDate(now + 7 * 86400000)) continue;
          const d = days.get(date) ?? { date, code: null, description: null, low: null, high: null, rain: null, reliability: null };
          const at = (key: string) => Array.isArray(a[key]) ? a[key][i] : undefined;
          if (weatherArea) {
            const code = at("weatherCodes"), description = at("weathers");
            if (!d.code && typeof code === "string" && /^[1-4]\d{2}$/.test(code)) d.code = code;
            if (typeof description === "string") d.description = description.slice(0, 300);
            const pop = numeric(at("pops"), 0, 100);
            if (pop !== null) d.rain = Math.max(d.rain ?? 0, pop);
            const reliability = at("reliabilities");
            if (typeof reliability === "string" && /^[ABC]$/.test(reliability)) d.reliability = reliability;
          }
          if (temperatureArea) {
            const t = numeric(at("temps"), -60, 60);
            if (t !== null && typeof time === "string") {
              const list = shortTemps.get(date) ?? [];
              list.push({ hour: new Date(Date.parse(time) + 9 * 3600000).getUTCHours(), value: t });
              shortTemps.set(date, list);
            }
            const low = numeric(at("tempsMin"), -60, 60), high = numeric(at("tempsMax"), -60, 60);
            if (low !== null) d.low = low;
            if (high !== null) d.high = high;
          }
          days.set(date, d);
        }
      }
    }
  }
  for (const [date, values] of shortTemps) {
    const d = days.get(date); if (!d) continue;
    const numbers = values.map(v => v.value), min = Math.min(...numbers), max = Math.max(...numbers);
    if (d.high === null && (values.length > 1 || values[0].hour !== 0)) d.high = max;
    if (d.low === null && (min !== max || values.length === 1 && values[0].hour === 0)) d.low = min;
  }
  for (const d of days.values()) if (d.low !== null && d.high !== null && d.low > d.high) { d.low = null; d.high = null; }
  const result = [...days.values()].filter(day => day.code !== null).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 7);
  if (!result.length) throw Error("INVALID_WEATHER_AREAS");
  return { city, issuedAt: issued, days: result };
}
export function temperature(value: number | null) { return value === null ? "—" : `${value}°`; }
