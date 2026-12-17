"use client";
import { useActionState, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { saveRecipe } from "@/app/actions/recipes";
import { recipeCategories, type Recipe, type RecipeResult, type RecipeCategory } from "@/lib/recipes";
import { useLocalDraft } from "@/components/useLocalDraft";
import styles from "./Recipes.module.css";
type Values = { title: string; category: RecipeCategory; summary: string; servings: string; ingredients: string; seasoning: string; steps: string; notes: string };
export function RecipeForm({ userId, post }: { userId: string; post?: Recipe }) {
  const initial = useMemo<Values>(() => ({
    title: post?.title ?? "", category: post?.category ?? "main", summary: post?.summary ?? "", servings: post?.servings ?? "",
    ingredients: post?.ingredients ?? "", seasoning: post?.seasoning ?? "", steps: post?.steps ?? "", notes: post?.notes ?? "",
  }), [post]);
  const [value, setValue] = useState(initial), [preview, setPreview] = useState(false);
  const dirty = JSON.stringify(value) !== JSON.stringify(initial);
  const draft = useLocalDraft("recipe:" + userId + ":" + (post?.id ?? "new"), value, dirty, post?.updated_at);
  const router = useRouter();
  const [state, action, pending] = useActionState<RecipeResult, FormData>(async (_state, data) => {
    try {
      const result = await saveRecipe(post?.id ?? null, data);
      if (result.id) { await draft.clear(); router.push("/recipes/" + result.id); router.refresh(); }
      return result;
    } catch { return { error: "저장 결과를 확인하지 못했습니다. 목록을 확인한 뒤 다시 시도해 주세요." }; }
  }, {});
  const change = (key: keyof Values, text: string) => setValue(previous => ({ ...previous, [key]: text }));
  return <form action={action} className={styles.form}>
    <aside className={styles.draft} aria-label="임시 저장"><p role="status">{draft.status}</p><p>이 기기·브라우저에만 임시 저장됩니다.</p>
      {draft.draft ? <div className={styles.actions}><button type="button" className={styles.secondary} onClick={() => { const saved = draft.restore(); if (saved) setValue(saved); }}>이어서 작성</button><button type="button" className={styles.secondary} onClick={() => void draft.discard()}>임시 기록 버리기</button></div> : null}
    </aside>
    <fieldset disabled={pending || !draft.ready || Boolean(draft.draft)}>
      <label>요리명 · 필수<input name="title" required maxLength={100} value={value.title} onChange={e => change("title", e.target.value)} placeholder="예: 대패 삼겹살 감자탕" /></label>
      <div className={styles.formColumns}><label>분류<select name="category" value={value.category} onChange={e => change("category", e.target.value)}>{Object.entries(recipeCategories).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        <label>기준 분량<input name="servings" maxLength={60} value={value.servings} onChange={e => change("servings", e.target.value)} placeholder="예: 3인분 · 닭다리살 300g 기준" /></label></div>
      <label>한 줄 메모<input name="summary" maxLength={200} value={value.summary} onChange={e => change("summary", e.target.value)} placeholder="어떤 때 다시 만들고 싶은 요리인가요?" /></label>
      <div className={styles.formColumns}><label>재료<span className={styles.formHelp}>한 줄에 하나씩 적으면 체크 목록이 됩니다. [채소]처럼 묶을 수도 있어요.</span><textarea name="ingredients" rows={10} maxLength={10000} value={value.ingredients} onChange={e => change("ingredients", e.target.value)} placeholder={"대패 삼겹살 200g\n감자 1개\n[채소]\n대파 1대"} /></label>
        <label>양념·육수<span className={styles.formHelp}>단위와 기준 분량을 함께 적으면 다시 만들 때 편해요.</span><textarea name="seasoning" rows={10} maxLength={10000} value={value.seasoning} onChange={e => change("seasoning", e.target.value)} placeholder={"다진 마늘 1큰술\n고추장 0.5큰술\n된장 1.5큰술"} /></label></div>
      <label>조리 순서<span className={styles.formHelp}>한 줄에 한 단계를 적어 주세요. 번호를 직접 쓰면 다음 번호 전까지의 주의사항도 같은 단계에 표시됩니다.</span><textarea name="steps" rows={9} maxLength={20000} value={value.steps} onChange={e => change("steps", e.target.value)} placeholder={"대패 삼겹살을 볶는다.\n감자와 육수를 넣고 끓인다.\n양념을 넣고 감자가 익을 때까지 끓인다."} /></label>
      <label>팁·메모<span className={styles.formHelp}>사리 추가, 대체 재료, 다음에 바꿀 점 등을 남겨 주세요.</span><textarea name="notes" rows={5} maxLength={10000} value={value.notes} onChange={e => change("notes", e.target.value)} /></label>
      <p className={styles.hint}>재료·양념·조리 순서 중 하나만 있어도 저장할 수 있습니다. 비워 둔 항목은 상세에서 숨깁니다.</p>
      <div className={styles.formToolbar}><button type="button" className={styles.secondary} aria-expanded={preview} onClick={() => setPreview(!preview)}>{preview ? "미리보기 접기" : "작성 내용 미리보기"}</button></div>
    </fieldset>
    {preview ? <section className={styles.previewPane} aria-label="레시피 미리보기"><h2>{value.title || "요리명"}</h2><p>{recipeCategories[value.category]}{value.servings ? " · " + value.servings : ""}</p>{value.summary ? <p>{value.summary}</p> : null}{(["ingredients", "seasoning", "steps", "notes"] as const).filter(key => value[key]).map(key => <div key={key}><h3>{{ ingredients: "재료", seasoning: "양념·육수", steps: "조리 순서", notes: "팁·메모" }[key]}</h3><p>{value[key]}</p></div>)}</section> : null}
    {state.error ? <p role="alert" className={styles.error}>{state.error}</p> : null}
    <button type="submit" className={styles.primary} disabled={pending || !draft.ready || Boolean(draft.draft)}>{pending ? "저장 중…" : post ? "수정 저장" : "레시피 저장"}</button>
  </form>;
}
