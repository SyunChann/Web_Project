import "server-only";
import { getJapanConvenienceItems } from "@/data/japanConvenience";
import { getRecipe, getRecipes } from "@/data/recipes";
import { getLatestChickenPrices, koreaPriceDates, type ChickenPrice } from "@/lib/chickenBreastPrices";
import {
  convenienceChains, convenienceDate, convenienceQuery, convenienceUrl,
  type ConvenienceChain, type ConvenienceItem,
} from "@/lib/japanConvenience";
import {
  recipeCategories, recipeIdValid, recipeLines, recipeSteps,
  type Recipe, type RecipeCategory, type RecipePreview,
} from "@/lib/recipes";

// 카카오톡 챗봇 스킬 서버 응답 (version 2.0)
// 주의: 사용자 발화와 botUserKey는 변수로만 사용하고 로그·모니터링에 남기지 않습니다.
const SITE = "https://syun-archive.vercel.app";
const TIME_LIMIT_MS = 3800; // 카카오 스킬 응답 제한 5초 안에 답하기 위한 내부 제한

type QuickReply =
  | { label: string; action: "block"; blockId: string; extra?: Record<string, string> }
  | { label: string; action: "message"; messageText: string; extra?: Record<string, string> };
type Button = { label: string; action: "webLink"; webLinkUrl: string };
type BasicCard = {
  title: string; description: string;
  thumbnail: { imageUrl: string; fixedRatio: boolean; altText: string };
  buttons: Button[];
};
type Output =
  | { simpleText: { text: string } }
  | { carousel: { type: "basicCard"; items: BasicCard[] } }
  | { listCard: { header: { title: string }; items: ListItem[] } }
  | { textCard: { title: string; description: string; buttons: Button[] } };
type ListItem = {
  title: string; description?: string; imageUrl?: string;
  action?: "block" | "message"; blockId?: string; messageText?: string;
  extra?: Record<string, string>; link?: { web: string };
};

// 챗봇 관리자센터 시나리오 블록 ID입니다. 발화 패턴 매칭에 기대지 않고 블록을 직접 호출합니다.
const BLOCKS = {
  convenience: "6b26d918aee03d574b9d6abf", // 편의점 신상품
  chicken: "6b26d93d6b1a2ed9063702ec", // 닭가슴살 최저가
  recipes: "6b26d96f67d90ad1932806b9", // 레시피 검색
} as const;
const menuReplies: QuickReply[] = [
  { label: "편의점 신상품", action: "block", blockId: BLOCKS.convenience },
  { label: "닭가슴살 최저가", action: "block", blockId: BLOCKS.chicken },
  { label: "레시피 검색", action: "block", blockId: BLOCKS.recipes },
];

export function truncate(value: string, max: number) {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length > max ? text.slice(0, Math.max(0, max - 1)).trimEnd() + "…" : text;
}
function truncateBlock(value: string, max: number) {
  return value.length > max ? value.slice(0, max - 1).trimEnd() + "…" : value;
}
// 카드 설명처럼 줄바꿈을 살려야 하는 문구용. 줄 안의 공백만 정리합니다.
function truncateLines(value: string, max: number) {
  const text = value.split("\n").map(line => line.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
  return truncateBlock(text, max);
}
function httpsUrl(raw: string | null | undefined) {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
function skillResponse(outputs: Output[], quickReplies: QuickReply[] = menuReplies) {
  return Response.json(
    { version: "2.0", template: { outputs: outputs.slice(0, 3), quickReplies: quickReplies.slice(0, 10) } },
    { headers: { "Cache-Control": "no-store" } },
  );
}
function textResponse(text: string, quickReplies: QuickReply[] = menuReplies) {
  return skillResponse([{ simpleText: { text: truncateBlock(text, 1000) } }], quickReplies);
}

type SkillInput = { params: Record<string, string>; clientExtra: Record<string, string>; utterance: string };
function stringRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const result: Record<string, string> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (typeof item === "string") result[key] = item;
    else if (typeof item === "number") result[key] = String(item);
  }
  return result;
}
async function readSkillInput(request: Request): Promise<SkillInput> {
  try {
    const body = await request.json() as {
      action?: { params?: unknown; clientExtra?: unknown };
      userRequest?: { utterance?: unknown };
    };
    return {
      params: stringRecord(body.action?.params),
      clientExtra: stringRecord(body.action?.clientExtra),
      utterance: typeof body.userRequest?.utterance === "string" ? body.userRequest.utterance : "",
    };
  } catch {
    return { params: {}, clientExtra: {}, utterance: "" };
  }
}
function secretOk(request: Request) {
  const secret = process.env.KAKAO_SKILL_SECRET;
  if (!secret) return true;
  const given = request.headers.get("x-kakao-skill-secret") ?? "";
  if (given.length !== secret.length) return false;
  let diff = 0;
  for (let i = 0; i < secret.length; i++) diff |= given.charCodeAt(i) ^ secret.charCodeAt(i);
  return diff === 0;
}
async function withTimeLimit<T>(work: Promise<T>, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>(resolve => { timer = setTimeout(() => resolve(fallback), TIME_LIMIT_MS); });
  try { return await Promise.race([work, timeout]); }
  finally { clearTimeout(timer); }
}
async function handleSkill(request: Request, work: (input: SkillInput) => Promise<Response>, fallbackText: string) {
  if (!secretOk(request)) return textResponse("요청을 확인할 수 없어요. 잠시 후 다시 시도해 주세요.");
  const input = await readSkillInput(request);
  try {
    return await withTimeLimit(work(input), textResponse(fallbackText));
  } catch {
    return textResponse(fallbackText);
  }
}

// ---------- 일본 편의점 신상품 ----------
const chainAliases: [ConvenienceChain, string[]][] = [
  ["seven_eleven", ["seven_eleven", "세븐일레븐", "세븐"]],
  ["familymart", ["familymart", "패밀리마트", "패미리마트", "패미마"]],
  ["lawson", ["lawson", "로손"]],
];
function pickChain(input: SkillInput): ConvenienceChain | "" {
  const candidates = [input.clientExtra.chain, input.params.chain, input.params.convenience_chain];
  for (const raw of candidates) {
    const found = chainAliases.find(([, aliases]) => raw && aliases.includes(raw.trim().toLowerCase()));
    if (found) return found[0];
  }
  const found = chainAliases.find(([, aliases]) => aliases.some(alias => input.utterance.includes(alias)));
  return found ? found[0] : "";
}
function convenienceCard(item: ConvenienceItem): BasicCard | null {
  const imageUrl = httpsUrl(item.image_url);
  if (!imageUrl) return null;
  const chainLabel = convenienceChains.find(chain => chain.key === item.chain)?.label ?? item.chain;
  const price = item.price_jpy !== null ? `${item.price_jpy.toLocaleString("ko-KR")}엔` : "가격 확인 필요";
  const release = convenienceDate(item.release_date);
  const buttons: Button[] = [];
  const official = convenienceUrl(item.product_url, item.chain);
  if (official) buttons.push({ label: "공식 상품 보기", action: "webLink", webLinkUrl: official });
  buttons.push({ label: "전체 목록", action: "webLink", webLinkUrl: `${SITE}/japan-convenience?chain=${item.chain}` });
  return {
    title: truncate(item.product_name, 50),
    description: truncateLines(`${chainLabel}\n${price}${release ? `\n${release} 출시` : ""}`, 230),
    thumbnail: { imageUrl, fixedRatio: true, altText: truncate(item.product_name, 50) },
    buttons,
  };
}
export async function kakaoConveniencePOST(request: Request) {
  return handleSkill(request, async input => {
    const chain = pickChain(input);
    if (!chain) {
      return textResponse("어느 편의점 신상품을 볼까요?\n아래에서 골라 주세요.", convenienceChains.map(item => ({
        label: item.label, action: "message" as const, messageText: `${item.label} 신상품`, extra: { chain: item.key },
      })));
    }
    const result = await getJapanConvenienceItems(convenienceQuery({ chain }));
    const label = convenienceChains.find(item => item.key === chain)?.label ?? chain;
    if (result.state === "unavailable" || !result.items.length) {
      return textResponse(`${label} 신상품을 지금 불러오지 못했어요.\n잠시 후 다시 시도해 주세요.`);
    }
    const cards = result.items.map(convenienceCard).filter((card): card is BasicCard => !!card).slice(0, 10);
    const replies: QuickReply[] = [
      ...convenienceChains.filter(item => item.key !== chain).map(item => ({
        label: item.label, action: "message" as const, messageText: `${item.label} 신상품`, extra: { chain: item.key },
      })),
      ...menuReplies.slice(1),
    ];
    if (cards.length) {
      return skillResponse([
        { simpleText: { text: `${label} 이번 주 신상품이에요.\n옆으로 넘겨 보세요.` } },
        { carousel: { type: "basicCard", items: cards } },
      ], replies);
    }
    const items: ListItem[] = result.items.slice(0, 5).map(item => {
      const official = convenienceUrl(item.product_url, item.chain);
      return {
        title: truncate(item.product_name, 50),
        description: truncateLines(`${item.price_jpy !== null ? `${item.price_jpy.toLocaleString("ko-KR")}엔` : "가격 확인 필요"}${convenienceDate(item.release_date) ? `\n${convenienceDate(item.release_date)} 출시` : ""}`, 100),
        ...(official ? { link: { web: official } } : {}),
      };
    });
    return skillResponse([{ listCard: { header: { title: truncate(`${label} 신상품`, 50) }, items } }], replies);
  }, "편의점 신상품 조회가 늦어지고 있어요. 잠시 후 다시 시도해 주세요.");
}

// ---------- 닭가슴살 최저가 ----------
const categoryLabels: Record<string, string> = { raw_frozen: "냉동 생", cooked: "조리", other: "기타" };
function chickenCard(item: ChickenPrice): BasicCard | null {
  const imageUrl = httpsUrl(item.image_url);
  const purchase = httpsUrl(item.product_url);
  if (!imageUrl || !purchase) return null;
  const unit = item.price_per_100g !== null ? `100g당 ${item.price_per_100g.toLocaleString("ko-KR")}원` : "단가 확인 필요";
  const shipping = item.shipping_krw === null ? "배송비 미확인" : item.shipping_krw === 0 ? "무료배송" : `배송비 ${item.shipping_krw.toLocaleString("ko-KR")}원`;
  const weight = item.total_weight_g >= 1000 ? `${(item.total_weight_g / 1000).toLocaleString("ko-KR")}kg` : `${item.total_weight_g}g`;
  return {
    title: truncate(item.product_name, 50),
    description: truncateLines(`${categoryLabels[item.category] ?? item.category} · ${unit}\n${item.price_krw.toLocaleString("ko-KR")}원 · ${shipping}\n${weight} · ${item.store}`, 230),
    thumbnail: { imageUrl, fixedRatio: true, altText: truncate(item.product_name, 50) },
    buttons: [{ label: "구매하기", action: "webLink", webLinkUrl: purchase }],
  };
}
export async function kakaoChickenPOST(request: Request) {
  return handleSkill(request, async () => {
    const result = await getLatestChickenPrices(30);
    if (!result.items.length || !result.collectedAt) {
      return textResponse("닭가슴살 가격 자료가 아직 없어요.\n매일 오전 8시와 오후 8시에 수집해요.");
    }
    const ranked = result.items.filter(item => item.price_per_100g !== null);
    const best: ChickenPrice[] = [];
    for (const category of ["raw_frozen", "cooked"]) {
      const first = ranked.find(item => item.category === category);
      if (first) best.push(first);
    }
    const ordered = [...best, ...ranked.filter(item => !best.includes(item))];
    const when = new Intl.DateTimeFormat("ko-KR", {
      timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
    }).format(new Date(result.collectedAt));
    const isFallback = koreaPriceDates(Date.parse(result.collectedAt)).date !== result.dates.date;
    const intro = [`${when} 수집 기준 닭가슴살 최저가예요.`, ...(isFallback ? ["오늘 자료가 없어 전날 자료를 보여드려요."] : []), "배송비가 확인되지 않은 상품은 단가 순위에서 제외했어요."].join("\n");
    const cards = ordered.map(chickenCard).filter((card): card is BasicCard => !!card).slice(0, 10);
    if (cards.length) {
      return skillResponse([
        { simpleText: { text: truncateBlock(intro, 1000) } },
        { carousel: { type: "basicCard", items: cards } },
      ]);
    }
    const items: ListItem[] = ordered.slice(0, 5).map(item => ({
      title: truncate(item.product_name, 50),
      description: truncateLines(`100g당 ${item.price_per_100g?.toLocaleString("ko-KR")}원\n${item.store}`, 100),
      ...(httpsUrl(item.product_url) ? { link: { web: httpsUrl(item.product_url)! } } : {}),
    }));
    return skillResponse([
      { simpleText: { text: truncateBlock(intro, 1000) } },
      { listCard: { header: { title: "닭가슴살 최저가" }, items } },
    ]);
  }, "닭가슴살 가격 조회가 늦어지고 있어요. 잠시 후 다시 시도해 주세요.");
}

// ---------- 요리 레시피 ----------
function recipeDetailId(input: SkillInput) {
  for (const raw of [input.clientExtra.recipeId, input.params.recipeId, input.params.id]) {
    if (raw && recipeIdValid(raw.trim())) return raw.trim();
  }
  const matched = input.utterance.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  return matched ? matched[0] : "";
}
function recipeSearch(input: SkillInput): { q: string; category: RecipeCategory | "" } {
  const categoryRaw = input.clientExtra.category ?? input.params.category ?? "";
  let category: RecipeCategory | "" = Object.hasOwn(recipeCategories, categoryRaw)
    ? categoryRaw as RecipeCategory
    : (Object.entries(recipeCategories) as [RecipeCategory, string][]).find(([, label]) => label === categoryRaw)?.[0] ?? "";
  if (!category) {
    const found = (Object.entries(recipeCategories) as [RecipeCategory, string][])
      .find(([, label]) => input.utterance.includes(label));
    if (found) category = found[0];
  }
  const paramQuery = (input.params.query ?? input.params.q ?? input.params.keyword ?? "").trim();
  if (paramQuery) return { q: paramQuery.slice(0, 80), category };
  const cleaned = input.utterance
    .replace(/레시피\s*(상세|검색|찾아줘|찾아|알려줘|보여줘)?/g, " ")
    .replace(/카테고리/g, " ")
    .replace(new RegExp(Object.values(recipeCategories).join("|"), "g"), " ")
    .replace(/\s+/g, " ").trim();
  return { q: cleaned.slice(0, 80), category };
}
const categoryReplies: QuickReply[] = (Object.entries(recipeCategories) as [RecipeCategory, string][]).map(([key, label]) => ({
  label, action: "message" as const, messageText: `${label} 레시피`, extra: { category: key },
}));
function recipeListResponse(posts: RecipePreview[], heading: string) {
  const items: ListItem[] = posts.slice(0, 5).map(post => ({
    title: truncate(post.title, 50),
    description: truncateLines(`${recipeCategories[post.category]}${post.summary ? `\n${post.summary}` : ""}`, 100),
    action: "message",
    messageText: `${post.title} 레시피`,
    extra: { recipeId: post.id },
  }));
  return skillResponse([
    { simpleText: { text: heading } },
    { listCard: { header: { title: "레시피" }, items } },
  ], categoryReplies);
}
function recipeDetailResponse(post: Recipe) {
  const ingredients = recipeLines(post.ingredients);
  const seasoning = recipeLines(post.seasoning);
  const steps = recipeSteps(post.steps);
  const material = [
    ingredients.length ? `재료\n${ingredients.join("\n")}` : "재료 정보가 없어요.",
    ...(seasoning.length ? [`양념\n${seasoning.join("\n")}`] : []),
  ].join("\n\n");
  const stepText = steps.length
    ? `조리 순서\n${steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}`
    : "조리 순서 정보가 없어요.";
  const long = material.length > 1000 || stepText.length > 1000;
  return skillResponse([
    {
      textCard: {
        title: truncate(post.title, 50),
        description: truncateLines(`${recipeCategories[post.category]}${post.servings ? ` · ${post.servings}` : ""}${post.summary ? `\n${post.summary}` : ""}`, 400),
        buttons: [
          { label: "상세 페이지 보기", action: "webLink", webLinkUrl: `${SITE}/recipes/${post.id}` },
          { label: "레시피 목록", action: "webLink", webLinkUrl: `${SITE}/recipes` },
        ],
      },
    },
    { simpleText: { text: truncateBlock(material, 1000) } },
    { simpleText: { text: truncateBlock(stepText + (long ? "\n\n긴 내용은 상세 페이지에서 확인해 주세요." : ""), 1000) } },
  ], categoryReplies);
}
export async function kakaoRecipesPOST(request: Request) {
  return handleSkill(request, async input => {
    const detailId = recipeDetailId(input);
    if (detailId) {
      const { post, error } = await getRecipe(detailId);
      if (!post) return textResponse(error ?? "해당 레시피를 찾지 못했어요.", categoryReplies);
      return recipeDetailResponse(post);
    }
    const { q, category } = recipeSearch(input);
    if (!q && !category) {
      return textResponse("어떤 레시피를 찾을까요?\n요리 이름이나 재료를 입력하거나, 아래 분류를 골라 주세요.", categoryReplies);
    }
    const result = await getRecipes({ q, category });
    if (result.error) return textResponse(result.error, categoryReplies);
    if (!result.posts.length) {
      return textResponse(`'${truncate(q || recipeCategories[category as RecipeCategory], 30)}' 레시피를 찾지 못했어요.\n다른 이름으로 검색해 보세요.`, categoryReplies);
    }
    if (q && result.posts.length === 1 && result.posts[0].title.replace(/\s*레시피$/, "") === q) {
      const { post } = await getRecipe(result.posts[0].id);
      if (post) return recipeDetailResponse(post);
    }
    const heading = q
      ? `'${truncate(q, 30)}' 레시피 ${result.count}개를 찾았어요.\n눌러서 자세히 보세요.`
      : `${recipeCategories[category as RecipeCategory]} 레시피예요.\n눌러서 자세히 보세요.`;
    return recipeListResponse(result.posts, heading);
  }, "레시피 조회가 늦어지고 있어요. 잠시 후 다시 시도해 주세요.");
}
