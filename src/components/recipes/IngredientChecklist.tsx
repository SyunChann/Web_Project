"use client";
import { recipeLines } from "@/lib/recipes";
import styles from "./Recipes.module.css";
export function IngredientChecklist({ value, label }: { value: string; label: string }) {
  return <ul className={styles.ingredientList} aria-label={label}>{recipeLines(value).map((line, index) =>
    /^\[.+\]$/.test(line) ? <li key={index} className={styles.ingredientHeading}>{line.slice(1, -1)}</li>
      : <li key={index}><label><input type="checkbox" /><span>{line}</span></label></li>
  )}</ul>;
}
