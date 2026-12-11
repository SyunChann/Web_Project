import "server-only";
import { unstable_cache } from "next/cache";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { storedRestaurantPhoto } from "@/lib/restaurantPhotos";
import type { Review } from "@/data/reviews";
import type { MerchandiseReview } from "@/data/merchandise";
import type { RestaurantsReview } from "@/data/restaurants";
import type { WatchItem } from "@/data/watchlist";
type Basic = { id: string; title: string; thumbnail: string; thumbnailAlt: string; createdAt: string; rating: number };
export type ReviewNeighbor = Basic & Pick<Review,"type">;
export type MerchandiseNeighbor = Basic & Pick<MerchandiseReview,"category">;
export type RestaurantNeighbor = Basic & Pick<RestaurantsReview,"scope"|"storeName"|"category">;
export type WatchNeighbor = Basic & Pick<WatchItem,"type"|"status"|"releaseLabel">;
type BySection = {reviews: ReviewNeighbor; merchandise: MerchandiseNeighbor; restaurants: RestaurantNeighbor; watchlist: WatchNeighbor};
type Section = keyof BySection;
type Pair<T> = {previous?: T; next?: T};
function decode(value: unknown) {
 if (!value || typeof value !== "object") return undefined;
 const row = value as Record<string, unknown>;
 if (typeof row.id !== "string" || typeof row.title !== "string" || typeof row.created_at !== "string") return undefined;
 return {
  id:row.id,title:row.title,createdAt:row.created_at,rating:Number(row.rating ?? 0),
  thumbnail:(row.scope === "overseas" ? storedRestaurantPhoto(typeof row.thumbnail === "string" ? row.thumbnail : null) : typeof row.thumbnail === "string" ? row.thumbnail : "") ?? "",
  thumbnailAlt:typeof row.thumbnail_alt === "string" ? row.thumbnail_alt : row.title,
  type:row.type,category:row.category,scope:row.scope ?? "domestic",storeName:row.store_name ?? row.title,
  status:row.status,releaseLabel:row.release_label ?? "",
 };
}
async function read(section: Section,id: string) {
 const client=createSupabasePublicClient();if(!client)return {};
 const {data,error}=await client.rpc("archive_neighbors_v1",{p_section:section,p_id:id});
 if(error||!data)return {};
 return {previous:decode(data.previous),next:decode(data.next)};
}
const reads = {
 reviews:unstable_cache((id:string)=>read("reviews",id),["review-neighbors-v1"],{revalidate:60,tags:["reviews"]}),
 merchandise:unstable_cache((id:string)=>read("merchandise",id),["merchandise-neighbors-v1"],{revalidate:60,tags:["merchandise-reviews"]}),
 restaurants:unstable_cache((id:string)=>read("restaurants",id),["restaurant-neighbors-v1"],{revalidate:60,tags:["restaurants","restaurant-reviews"]}),
 watchlist:unstable_cache((id:string)=>read("watchlist",id),["watch-neighbors-v1"],{revalidate:60,tags:["watchlist"]}),
};
export async function getContentNeighbors<S extends Section>(section:S,id:string):Promise<Pair<BySection[S]>> {
 return await reads[section](id) as Pair<BySection[S]>;
}
export async function getStaticContentIds(table:"reviews"|"merchandise_reviews"|"restaurant_reviews"|"watchlist_items"|"travel") {
 const client=createSupabasePublicClient();if(!client)return [];
 // Additional records remain available through Next's default dynamicParams behavior.
 const {data,error}=await client.from(table).select("id").order("id").limit(1000);
 return error ? [] : (data ?? []).map(item=>({id:String(item.id)}));
}
