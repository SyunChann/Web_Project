export const recipeCategories = { main: "메인 요리", soup: "국·탕·전골", side: "반찬", sauce: "소스·양념", basic: "손질·기본" } as const;
export type RecipeCategory = keyof typeof recipeCategories;
export type Recipe = {
  id: string; title: string; category: RecipeCategory; summary: string; servings: string;
  ingredients: string; seasoning: string; steps: string; notes: string;
  author_id: string | null; author_name: string; created_at: string; updated_at: string;
};
export type RecipePreview = Pick<Recipe, "id" | "title" | "category" | "summary" | "servings" | "author_name" | "created_at"> & { ingredient_preview: string; step_count: number };
export type RecipeResult = { id?: string; error?: string };
export const recipePageSize = 12;
export const recipeIdValid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
export function recipeLines(value: string) {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}
export function recipeSteps(value: string) {
  const lines = recipeLines(value);
  const numbered = /^\d+\s*[.)．]\s*/;
  if (!numbered.test(lines[0] ?? "")) return lines.map(line => line.replace(numbered, ""));
  const steps: string[] = [];
  for (const line of lines) {
    if (numbered.test(line)) steps.push(line.replace(numbered, ""));
    else steps[steps.length - 1] += "\n" + line;
  }
  return steps;
}
export function recipeFilters(params: Record<string, string | string[] | undefined>) {
  const q = typeof params.q === "string" ? params.q.replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 80) : "";
  const category = typeof params.category === "string" && Object.hasOwn(recipeCategories, params.category) ? params.category : "";
  const raw = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(raw) && raw >= 1 ? Math.min(raw, 10000) : 1;
  return { q, category, page };
}
export function recipeHref(filters: ReturnType<typeof recipeFilters>, page = 1) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category);
  if (page > 1) params.set("page", String(page));
  return "/recipes" + (params.size ? "?" + params.toString() : "");
}
export function readRecipePayload(data: FormData) {
  const text = (key: string, max: number, required = false) => {
    const raw = data.get(key);
    if (raw !== null && typeof raw !== "string") throw Error("텍스트로 입력해 주세요.");
    const value = (raw ?? "").replace(/\r\n?/g, "\n").trim();
    if (value.length > max || (required && !value)) throw Error(key === "title" ? "요리명은 1~100자로 입력해 주세요." : "입력 길이와 필수 항목을 확인해 주세요.");
    return value;
  };
  const title = text("title", 100, true), category = text("category", 20);
  if (!Object.hasOwn(recipeCategories, category)) throw Error("요리 분류를 선택해 주세요.");
  const result = {
    title, category: category as RecipeCategory, summary: text("summary", 200), servings: text("servings", 60),
    ingredients: text("ingredients", 10000), seasoning: text("seasoning", 10000), steps: text("steps", 20000), notes: text("notes", 10000),
  };
  if (![result.ingredients, result.seasoning, result.steps].some(Boolean)) throw Error("재료·양념·조리 순서 중 하나 이상을 적어 주세요.");
  return result;
}
