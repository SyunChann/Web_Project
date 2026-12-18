import Link from "next/link";
import { notFound } from "next/navigation";
import { loginHref } from "@/lib/returnTo";
import { isRecipeAdmin } from "@/lib/recipeAccess";
import { CookingPot, ListChecks, NotebookPen } from "lucide-react";
import { getRecipe } from "@/data/recipes";
import { recipeCategories, recipeSteps } from "@/lib/recipes";
import { getSupabaseServerSession } from "@/lib/supabase/session";
import { postMetadata, searchTitle } from "@/lib/postMetadata";
import { IngredientChecklist } from "@/components/recipes/IngredientChecklist";
import { DeleteRecipeButton } from "@/components/recipes/DeleteRecipeButton";
import styles from "@/components/recipes/Recipes.module.css";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { post } = await getRecipe(id);
  return postMetadata({ title: post ? searchTitle(post.title, ["레시피"]) : "요리 레시피", description: post?.summary || post?.ingredients, path: "/recipes/" + id });
}
export default async function RecipeDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, { post, error } = await getRecipe(id);
  if (!error && !post) notFound();
  const { user, supabase } = await getSupabaseServerSession();
  const admin = await isRecipeAdmin(supabase, user);
  if (error || !post) return <main className={styles.page}><Link prefetch={false} href="/recipes" className={styles.back}>← 요리 레시피 목록</Link><p className={styles.empty} role="status">{error}</p></main>;
  const hasIngredients = Boolean(post.ingredients || post.seasoning);
  return <main className={styles.page}><article className={styles.article}>
    <Link href="/recipes" className={styles.back}>← 요리 레시피 목록</Link>
    <header className={styles.hero}><div><div className={styles.badges}><span>{recipeCategories[post.category]}</span>{post.servings ? <span>{post.servings}</span> : null}</div><h1 className={styles.detailTitle}>{post.title}</h1>{post.summary ? <p className={styles.description}>{post.summary}</p> : null}<div className={styles.meta}><span>{post.author_name}</span><time dateTime={post.updated_at}>{new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeZone: "Asia/Seoul" }).format(new Date(post.updated_at))} 기록</time></div></div>
      {user && (admin || user.id === post.author_id) ? <div className={styles.actions}><Link href={"/recipes/" + id + "/edit"} className={styles.secondary}>수정</Link><DeleteRecipeButton id={id} /></div> : !user ? <Link href={loginHref("/recipes/" + id + "/edit")} prefetch={false} className={styles.secondary}>로그인하고 수정·삭제</Link> : <p className={styles.hint}>작성자 또는 관리자만 수정·삭제할 수 있습니다.</p>}
    </header>
    <div className={styles.detailGrid} style={hasIngredients ? undefined : { gridTemplateColumns: "1fr" }}>
      {hasIngredients ? <aside className={styles.ingredients}><h2><ListChecks size={19} aria-hidden="true" />준비할 것</h2><p className={styles.hint}>준비한 재료를 체크하며 확인하세요.</p>{post.ingredients ? <section><h3>재료</h3><IngredientChecklist key={id + ":ingredients"} value={post.ingredients} label="재료 체크 목록" /></section> : null}{post.seasoning ? <section><h3>양념·육수</h3><IngredientChecklist key={id + ":seasoning"} value={post.seasoning} label="양념 체크 목록" /></section> : null}</aside> : null}
      <div>{post.steps ? <section className={styles.section}><h2><CookingPot size={20} aria-hidden="true" />이렇게 만들어요</h2><ol className={styles.steps}>{recipeSteps(post.steps).map((step, index) => <li key={index}><span>{step}</span></li>)}</ol></section> : <section className={styles.section}><h2><NotebookPen size={19} aria-hidden="true" />레시피 노트</h2><p className={styles.hint}>재료와 비율을 먼저 적어 둔 메모입니다.</p></section>}
      {post.notes ? <section className={styles.section}><h2><NotebookPen size={19} aria-hidden="true" />팁·메모</h2><p className={styles.notes}>{post.notes}</p></section> : null}</div>
    </div>
  </article></main>;
}
