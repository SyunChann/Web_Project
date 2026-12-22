"use server";
import { observeApi } from "@/lib/apiMonitoring";
import { databaseObservation } from "@/lib/apiMonitoringModel";
import { randomUUID } from "node:crypto";
import { isRecipeAdmin } from "@/lib/recipeAccess";
import { revalidatePath, updateTag } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readRecipePayload, recipeIdValid, type RecipeResult } from "@/lib/recipes";

function refresh(id: string) {
  updateTag("recipes"); revalidatePath("/"); revalidatePath("/recipes"); revalidatePath("/recipes/" + id); revalidatePath("/sitemap.xml");
}
export async function saveRecipe(id: string | null, data: FormData): Promise<RecipeResult> {
  try {
    const db = await createSupabaseServerClient();
    if (!db) return { error: "로그인 설정을 확인해 주세요." };
    const { data: { user } } = await db.auth.getUser();
    if (!user || !user.email_confirmed_at || user.is_anonymous) return { error: "이메일 인증 후 로그인해 주세요." };
    if (id && !recipeIdValid(id)) return { error: "레시피 주소를 확인해 주세요." };
    let payload;
    try { payload = readRecipePayload(data); } catch (error) { return { error: error instanceof Error ? error.message : "입력 내용을 확인해 주세요." }; }
    const admin = id ? await isRecipeAdmin(db, user) : false;
    if (id) {
      const { data: old, error } = await db.from("recipe_posts").select("author_id").eq("id", id).maybeSingle();
      if (error || !old || (!admin && old.author_id !== user.id)) return { error: "작성자 또는 관리자만 수정할 수 있습니다." };
    }
    const { data: profile } = await db.from("member_profiles").select("nickname").eq("user_id", user.id).maybeSingle();
    const authorName = typeof profile?.nickname === "string" ? profile.nickname.slice(0, 60) : "요리 친구";
    const postId = id ?? randomUUID();
    let result;
    if (id) {
      let query = db.from("recipe_posts").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", id);
      if (!admin) query = query.eq("author_id", user.id);
      result = await observeApi("recipes-save", async () => query.select("id").maybeSingle(), databaseObservation);
    } else {
      result = await observeApi("recipes-save", async () => db.from("recipe_posts").insert({ ...payload, id: postId, author_id: user.id, author_name: authorName }).select("id").single(), databaseObservation);
    }
    if (result.error || !result.data) return { error: "저장하지 못했습니다. 입력 내용과 로그인 상태를 확인해 주세요." };
    refresh(postId); return { id: postId };
  } catch { return { error: "저장 결과를 확인하지 못했습니다. 목록을 확인한 뒤 다시 시도해 주세요." }; }
}
export async function deleteRecipe(id: string): Promise<RecipeResult> {
  try {
    const db = await createSupabaseServerClient();
    if (!db || !recipeIdValid(id)) return { error: "로그인 상태와 레시피 주소를 확인해 주세요." };
    const { data: { user } } = await db.auth.getUser();
    if (!user || !user.email_confirmed_at || user.is_anonymous) return { error: "로그인이 필요합니다." };
    const admin = await isRecipeAdmin(db, user);
    let query = db.from("recipe_posts").delete().eq("id", id);
    if (!admin) query = query.eq("author_id", user.id);
    const { data, error } = await observeApi("recipes-delete", async () => query.select("id").maybeSingle(), databaseObservation);
    if (error || !data) return { error: "작성자 또는 관리자만 삭제할 수 있습니다." };
    refresh(id); return { id };
  } catch { return { error: "삭제하지 못했습니다. 잠시 후 다시 시도해 주세요." }; }
}
