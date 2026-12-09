"use server";
import { getGameDealsPage } from "@/data/discovery";
// Public read-only data. The data layer validates page bounds and fixes the provider URL and page size.
export async function loadMoreGameDeals(page: number) {
  return getGameDealsPage(page);
}
