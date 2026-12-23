export function validTravelDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? value : null;
}
export function formatTravelPeriod(start: unknown, end: unknown) {
  const first = validTravelDate(start), last = validTravelDate(end);
  if (!first && !last) return "여행일 미입력";
  const dates = [first, last].filter((value): value is string => !!value).sort();
  const from = dates[0].replaceAll("-", "."), to = dates.at(-1)!.replaceAll("-", ".");
  return from === to ? from : from + " ~ " + to;
}
