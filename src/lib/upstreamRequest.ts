import "server-only";
export type UpstreamReason = "timeout" | "rate-limit" | "invalid-response" | "network" | "upstream";
export class UpstreamError extends Error {
  constructor(public reason: UpstreamReason, public retryMs = 15000) { super(reason); this.name = "UpstreamError"; }
}
const inFlight = new Map<string, Promise<unknown>>();
const failures = new Map<string, { until: number; reason: UpstreamReason }>();
const MAX_ENTRIES = 128;
function timedOut(error: unknown) {
  const name = error && typeof error === "object" && "name" in error ? error.name : "";
  return name === "TimeoutError" || name === "AbortError";
}
function retryDelay(value: string | null) {
  if (!value) return 15000;
  const seconds = Number(value);
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(value) - Date.now();
  return Number.isFinite(ms) ? Math.max(15000, Math.min(60000, ms)) : 15000;
}
// Per-instance request coalescing and short failure backoff. Success data stays in Next's data cache.
export function requestUpstream<T>(url: string, read: (response: Response) => Promise<T>, timeoutMs = 8000): Promise<T> {
  const now = Date.now();
  for (const [key, failure] of failures) if (failure.until <= now) failures.delete(key);
  const blocked = failures.get(url);
  if (blocked) return Promise.reject(new UpstreamError(blocked.reason, blocked.until - now));
  const pending = inFlight.get(url);
  if (pending) return pending as Promise<T>;
  if (inFlight.size >= MAX_ENTRIES) return Promise.reject(new UpstreamError("rate-limit"));
  const operation = (async () => {
    let response: Response;
    try {
      response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(timeoutMs), headers: { Accept: "application/json", "User-Agent": "SyunArchive/1.0 (+https://syun-archive.vercel.app)" } });
    } catch (error) { throw new UpstreamError(timedOut(error) ? "timeout" : "network"); }
    if (!response.ok) throw new UpstreamError(response.status === 429 ? "rate-limit" : "upstream", response.status === 429 ? retryDelay(response.headers?.get("retry-after") ?? null) : 15000);
    try { return await read(response); }
    catch (error) { throw error instanceof UpstreamError ? error : new UpstreamError(timedOut(error) ? "timeout" : "invalid-response"); }
  })().catch((error: unknown) => {
    const safe = error instanceof UpstreamError ? error : new UpstreamError("network");
    if (failures.size >= MAX_ENTRIES) failures.delete(failures.keys().next().value!);
    failures.set(url, { until: Date.now() + safe.retryMs, reason: safe.reason });
    throw safe;
  }).finally(() => { inFlight.delete(url); });
  inFlight.set(url, operation);
  return operation;
}
