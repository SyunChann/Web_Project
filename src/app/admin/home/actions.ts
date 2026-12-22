"use server";
import { revalidatePath, updateTag } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/admin";
import { homeRecordReference } from "@/lib/homeMagazine";
import { readHomeRecord } from "@/data/homeFeed";

export type HomeFeaturedState = { error?: string; saved?: boolean };
export async function saveHomeFeatured(_previous: HomeFeaturedState, form: FormData): Promise<HomeFeaturedState> {
  try {
    const db = await createSupabaseServerClient();
    if (!db) return { error: "로그인 설정을 확인해 주세요." };
    const { data: { user } } = await db.auth.getUser();
    if (!user?.email_confirmed_at || user.is_anonymous || !isAdminUser(user)) return { error: "관리자만 대표 기록을 변경할 수 있습니다." };
    const admin = await db.rpc("is_admin");
    if (admin.error || admin.data !== true) return { error: "관리자 권한을 확인하지 못했습니다." };
    if (form.get("mode") === "auto") {
      const { error } = await db.from("home_featured_record").delete().eq("singleton", true);
      if (error) return { error: "대표 기록 설정을 저장하지 못했습니다." };
    } else {
      const raw = form.get("record");
      const reference = typeof raw === "string" ? homeRecordReference(raw.trim()) : null;
      if (!reference) return { error: "이 사이트의 콘텐츠·기대작·상품·맛집·여행·술 상세 주소를 입력해 주세요." };
      const entry = await readHomeRecord(reference.source, reference.id);
      if (!entry?.image) return { error: "공개된 글과 사용 가능한 대표 사진이 있는지 확인해 주세요." };
      const { error } = await db.from("home_featured_record").upsert({ singleton: true, source: reference.source, record_id: reference.id, updated_at: new Date().toISOString() }, { onConflict: "singleton" });
      if (error) return { error: "대표 기록 설정을 저장하지 못했습니다." };
    }
    updateTag("home-featured");
    revalidatePath("/");
    revalidatePath("/admin/home");
    return { saved: true };
  } catch { return { error: "변경하지 못했습니다. 잠시 후 다시 확인해 주세요." }; }
}
