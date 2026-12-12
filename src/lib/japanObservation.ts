import { japanDate, type JapanCity } from "@/lib/japanWeather";

export type JapanObservation = { date: string; observedAt: string; station: string; stationName: string; rain10m: number | null; low: number | null; high: number | null };
const record = (value: unknown): Record<string, unknown> | null => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
export function observationBucket(value: string, now = Date.now()): string | null {
  const epoch = Date.parse(value);
  if (!Number.isFinite(epoch) || epoch > now + 300000 || now - epoch > 1800000 || japanDate(epoch) !== japanDate(now)) return null;
  const date = new Date(epoch + 9 * 3600000), hour = Math.floor(date.getUTCHours() / 3) * 3;
  return `${japanDate(epoch).replaceAll("-", "")}_${String(hour).padStart(2, "0")}`;
}
function observationTime(key: string) {
  if (!/^\d{14}$/.test(key)) return null;
  const local = `${key.slice(0,4)}-${key.slice(4,6)}-${key.slice(6,8)}T${key.slice(8,10)}:${key.slice(10,12)}:${key.slice(12,14)}`;
  const epoch = Date.parse(`${local}+09:00`);
  return Number.isFinite(epoch) && new Date(epoch + 9 * 3600000).toISOString().slice(0,19) === local ? `${local}+09:00` : null;
}
function reading(value: unknown) {
  if (!Array.isArray(value) || value[1] !== 0 || typeof value[0] !== "number" || !Number.isFinite(value[0]) || value[0] < -60 || value[0] > 60) return null;
  return value[0] as number;
}
function extremeToday(value: unknown, when: string) {
  const time = record(value);
  if (!time) return true;
  const hour = time.hour, minute = time.minute;
  if (typeof hour !== "number" || !Number.isInteger(hour) || hour < 0 || hour > 23 || typeof minute !== "number" || !Number.isInteger(minute) || minute < 0 || minute > 59) return false;
  // Extreme-time objects contain UTC hours; convert inside the observation's JST day.
  const start = Date.parse(`${japanDate(when)}T00:00:00+09:00`);
  return start + ((hour + 9) % 24) * 3600000 + minute * 60000 <= Date.parse(when);
}
export function currentObservation(value: JapanObservation, now = Date.now()) {
  const epoch = Date.parse(value.observedAt);
  return Number.isFinite(epoch) && epoch <= now && now - epoch <= 1800000 && value.date === japanDate(now);
}
export function parseJapanObservation(value: unknown, city: JapanCity, now = Date.now()): JapanObservation {
  const payload = record(value);
  if (!payload) throw Error("INVALID_OBSERVATION");
  const keys = Object.keys(payload).filter(key => /^\d{14}$/.test(key)).sort().reverse();
  for (const key of keys) {
    const when = observationTime(key), r = record(payload[key]);
    if (!when || !r || Date.parse(when) > now || japanDate(when) !== japanDate(now)) continue;
    // 00:00 closes the previous day and can still carry yesterday's extremes.
    if (key.slice(8) === "000000") throw Error("NO_TODAY_OBSERVATION");
    const rain = r.precipitation10m;
    const result: JapanObservation = { date: japanDate(when), observedAt: when, station: city.station, stationName: city.slug === "naha" ? "나하" : city.name,
      rain10m: Array.isArray(rain) && rain[1] === 0 && typeof rain[0] === "number" && rain[0] >= 0 && rain[0] <= 200 ? rain[0] : null,
      low: extremeToday(r.minTempTime, when) ? reading(r.minTemp) : null,
      high: extremeToday(r.maxTempTime, when) ? reading(r.maxTemp) : null };
    if (!currentObservation(result, now) || result.low === null && result.high === null) throw Error("NO_VALID_OBSERVATION");
    if (result.low !== null && result.high !== null && result.low > result.high) throw Error("INVALID_OBSERVATION_RANGE");
    return result;
  }
  throw Error("NO_TODAY_OBSERVATION");
}
