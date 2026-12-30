"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./JapanDrugstore.module.css";

export function DrugstoreProductImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || src === failed) return null;
  return <Image
    src={src}
    alt={name}
    width={96}
    height={112}
    unoptimized
    loading="lazy"
    decoding="async"
    referrerPolicy="no-referrer"
    className={styles.productImage}
    data-drugstore-image
    onError={() => setFailed(src)}
  />;
}
