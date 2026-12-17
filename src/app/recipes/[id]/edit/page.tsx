import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { loginHref } from "@/lib/returnTo";
import { isRecipeAdmin } from "@/lib/recipeAccess";
import { getRecipe } from "@/data/recipes";
import { getSupabaseServerSession } from "@/lib/supabase/session";
import { RecipeForm } from "@/components/recipes/RecipeForm";
import styles from "@/components/recipes/Recipes.module.css";
export const metadata = { title: "레시피 수정 | 취향 보관소", robots: { index: false, follow: false } };
export default async function EditRecipe({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { user, supabase } = await getSupabaseServerSession();
  if (!user) redirect(loginHref("/recipes/" + encodeURIComponent(id) + "/edit"));
  const { post, error } = await getRecipe(id);
  if (!error && !post) notFound();
  const admin = await isRecipeAdmin(supabase, user);
  if (post && !admin && user.id !== post.author_id) redirect("/recipes/" + id);
  return <main className={styles.page}><div className={styles.formWrap}><Link href={"/recipes/" + encodeURIComponent(id)} className={styles.back}>← 레시피 상세</Link><header className={styles.hero}><div><p className={styles.eyebrow}>EDIT RECIPE</p><h1>레시피 다듬기</h1></div></header>{post && !error ? <RecipeForm key={user.id + ":" + post.id} userId={user.id} post={post} /> : <p className={styles.empty} role="status">{error}</p>}</div></main>;
}
