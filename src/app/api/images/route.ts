import { optimizedImageResponse } from "@/lib/imageOptimizer";
export const runtime = "nodejs";
export const maxDuration = 30;
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  if (params.getAll("src").length !== 1 || params.getAll("w").length !== 1 || [...params.keys()].some(key => key !== "src" && key !== "w")) {
    return new Response(null, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  return optimizedImageResponse(params.get("src")!, Number(params.get("w")));
}
