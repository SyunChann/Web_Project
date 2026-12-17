import Link from "next/link";
import { redirect } from "next/navigation";
import { loginHref } from "@/lib/returnTo";
import { getSupabaseServerSession } from "@/lib/supabase/session";
import { RecipeForm } from "@/components/recipes/RecipeForm";
import styles from "@/components/recipes/Recipes.module.css";
export const metadata = { title: "레시피 쓰기 | 취향 보관소", robots: { index: false, follow: false } };
export default async function NewRecipePage() {
  const { user } = await getSupabaseServerSession();
  if (!user) redirect(loginHref("/recipes/new"));
  return <main className={styles.page}><div className={styles.formWrap}><Link href="/recipes" className={styles.back}>← 요리 레시피 목록</Link><header className={styles.hero}><div><p className={styles.eyebrow}>NEW RECIPE</p><h1>나만의 레시피 쓰기</h1><p className={styles.description}>다음에도 맛있게 만들 수 있도록, 재료와 순서를 남겨 주세요.</p></div></header><RecipeForm key={user.id} userId={user.id} /></div></main>;
}
