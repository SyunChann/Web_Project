import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, ChefHat, Plus } from "lucide-react";
import Pagination from "@/components/Pagination";
import { RecipeListFreshness } from "@/components/recipes/RecipeListFreshness";
import { DeleteRecipeButton } from "@/components/recipes/DeleteRecipeButton";
import { getSupabaseServerSession } from "@/lib/supabase/session";
import { loginHref } from "@/lib/returnTo";
import { isRecipeAdmin } from "@/lib/recipeAccess";
import { getRecipes } from "@/data/recipes";
import { recipeCategories, recipeHref, recipeLines, recipePageSize } from "@/lib/recipes";
import styles from "@/components/recipes/Recipes.module.css";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "요리 레시피 | 취향 보관소", description: "다시 만들고 싶은 요리의 재료와 양념, 조리 순서를 기록합니다.", alternates: { canonical: "/recipes" } };
export default async function RecipesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [result, { user, supabase }] = await Promise.all([getRecipes(await searchParams), getSupabaseServerSession()]);
  const { filters, posts, count, page, error } = result;
  const pages = Math.max(1, Math.ceil(count / recipePageSize));
  const admin = await isRecipeAdmin(supabase, user);
  const owned = user && supabase && posts.length && !admin
    ? await supabase.from("recipe_posts").select("id").eq("author_id", user.id).in("id", posts.map(post => post.id))
    : { data: admin ? posts.map(post => ({ id: post.id })) : [], error: null };
  const ownedIds = new Set((owned.data ?? []).map(post => post.id));

  return <main className={styles.page}>
    <RecipeListFreshness />
    <header className={styles.hero}><div><p className={styles.eyebrow}>MY RECIPE BOOK</p><h1>요리 레시피</h1><p className={styles.description}>다시 만들고 싶은 한 접시.<br />재료와 양념, 나만의 조리 메모를 모아 둡니다.</p></div><Link href="/recipes/new" className={styles.primary}><Plus size={16} aria-hidden="true" />레시피 쓰기</Link></header>
    <form action="/recipes" className={styles.filters} role="search" aria-label="레시피 검색">{filters.category ? <input name="category" type="hidden" value={filters.category} /> : null}<label>요리·재료 검색<input name="q" type="search" defaultValue={filters.q} placeholder="요리 이름·재료·양념으로 검색" maxLength={80} /></label><button type="submit" className={styles.primary}>검색</button>{filters.q ? <Link prefetch={false} href={recipeHref({ ...filters, q: "" })} className={styles.secondary}>검색 초기화</Link> : null}</form>
    <nav className={styles.tabs} aria-label="레시피 분류"><Link href={recipeHref({ ...filters, category: "" })} aria-current={!filters.category ? "page" : undefined}>전체</Link>{Object.entries(recipeCategories).map(([key, label]) => <Link key={key} href={recipeHref({ ...filters, category: key })} aria-current={filters.category === key ? "page" : undefined}>{label}</Link>)}</nav>
    {user && owned.error ? <p className={styles.manageHint} role="status">관리 정보를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.</p> : null}
    {user && !owned.error && posts.length > 0 && ownedIds.size === 0 ? <p className={styles.manageHint}>작성자 또는 관리자에게 수정·삭제 버튼이 표시됩니다.</p> : null}
    {!user ? <p className={styles.manageHint}><Link href={loginHref("/recipes")}>로그인하고 내 레시피 수정·삭제</Link></p> : null}
    <div className={styles.meta}><BookOpen size={14} aria-hidden="true" /><span>{count}개의 레시피 · 최신순</span></div>
    {error ? <p role="status" className={styles.empty}>{error}</p> : posts.length ? <div className={styles.grid} id="recipe-results">{posts.map(post => <article key={post.id} className={styles.card} data-recipe-id={post.id}><Link prefetch={false} href={"/recipes/" + post.id} className={styles.cardLink}>
      <div className={styles.cardTop}><ChefHat size={19} strokeWidth={1.5} aria-hidden="true" /><span>{recipeCategories[post.category]}</span></div><h2>{post.title}</h2><p className={styles.cardSummary}>{post.summary || "나만의 재료와 조리 메모를 확인해 보세요."}</p>
      {post.ingredient_preview ? <p className={styles.preview}>{recipeLines(post.ingredient_preview).filter(line => !/^\[/.test(line)).slice(0, 5).join(" · ")}</p> : <p className={styles.preview}>{post.step_count ? "조리 순서를 담은 레시피 노트" : "양념과 비율을 담은 레시피 노트"}</p>}
      <div className={styles.cardFooter}><span>{[post.servings, post.step_count ? post.step_count + "단계" : "재료·양념 메모"].filter(Boolean).join(" · ")}</span><ArrowUpRight size={16} aria-hidden="true" /></div>
    </Link>{ownedIds.has(post.id) ? <nav className={styles.cardActions} aria-label={post.title + " 관리"}><Link prefetch={false} href={"/recipes/" + post.id + "/edit"} className={styles.secondary}>수정</Link><DeleteRecipeButton id={post.id} /></nav> : null}</article>)}</div> : <div className={styles.empty}><h2>{filters.q || filters.category ? "조건에 맞는 레시피가 없습니다" : "첫 레시피를 남겨 보세요"}</h2><p>재료와 양념만 적어 두어도 다음 요리의 시작이 됩니다.</p></div>}
    {!error && pages > 1 ? <div className={styles.pagination}><Pagination currentPage={page} totalPages={pages} getHref={value => recipeHref(filters, value)} theme="green" /></div> : null}
  </main>;
}
