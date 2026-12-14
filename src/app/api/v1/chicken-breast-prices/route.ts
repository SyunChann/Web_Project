import { chickenPricesGET, chickenPricesOPTIONS } from "@/lib/chickenBreastPrices";

export async function GET(request: Request) {
  return chickenPricesGET(request);
}

export async function OPTIONS() {
  return chickenPricesOPTIONS();
}
