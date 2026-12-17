"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteRecipe } from "@/app/actions/recipes";
import styles from "./Recipes.module.css";
export function DeleteRecipeButton({ id }: { id: string }) {
  const [pending, start] = useTransition(); const [error, setError] = useState(""); const router = useRouter();
  return <div><button className={styles.secondary} disabled={pending} onClick={() => {
    if (!confirm("이 레시피를 삭제할까요?")) return;
    start(async () => {
      try { const result = await deleteRecipe(id); if (result.error) setError(result.error); else { router.push("/recipes"); router.refresh(); } }
      catch { setError("삭제하지 못했습니다. 잠시 후 다시 시도해 주세요."); }
    });
  }}>{pending ? "삭제 중…" : "삭제"}</button>{error ? <p role="alert" className={styles.error}>{error}</p> : null}</div>;
}
