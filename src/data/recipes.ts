import "server-only";
import { observeApi } from "@/lib/apiMonitoring";
import { databaseObservation } from "@/lib/apiMonitoringModel";
import { cache } from "react";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { recipeFilters, recipeIdValid, type Recipe, type RecipePreview } from "@/lib/recipes";

const unavailable = "레시피를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
async function readList(filters: ReturnType<typeof recipeFilters>) {
  const db = createSupabasePublicClient();
  if (!db) throw Error("Recipe database unavailable");
  const { data, error } = await observeApi("recipes-read", async () => db.rpc("recipe_list_page_v1", { p_query: filters.q, p_category: filters.category, p_page: filters.page }).abortSignal(AbortSignal.timeout(8000)), result => result.error ? databaseObservation(result) : !result.data || !Array.isArray(result.data.items) || !Number.isFinite(result.data.total_count) ? { state: "invalid-response" } : { state: result.data.items.length ? "ok" : "empty" });
  if (error || !data || !Array.isArray(data.items) || !Number.isFinite(data.total_count)) throw Error("Recipe list unavailable");
  return { posts: data.items as RecipePreview[], count: data.total_count as number, page: data.page as number };
}
export async function getRecipes(params: Record<string, string | string[] | undefined>) {
  const filters = recipeFilters(params);
  try { return { ...await readList(filters), filters, error: null }; }
  catch { return { posts: [] as RecipePreview[], count: 0, page: filters.page, filters, error: unavailable }; }
}
export const getRecipe = cache(async (id: string) => {
  if (!recipeIdValid(id)) return { post: null, error: null };
  const db = createSupabasePublicClient();
  if (!db) return { post: null, error: unavailable };
  try {
    const { data, error } = await observeApi("recipes-read", async () => db.from("recipe_posts").select("*").eq("id", id).abortSignal(AbortSignal.timeout(8000)).maybeSingle(), databaseObservation);
    return { post: data as Recipe | null, error: error ? unavailable : null };
  } catch { return { post: null, error: unavailable }; }
});
