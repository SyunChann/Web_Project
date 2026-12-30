"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./JapanDrugstore.module.css";

export function DrugstoreProductImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  if (!src) return null;
  if (src === failed) return <div className={styles.imageFailure} data-drugstore-image-state="failed">
    <span>사진 연결 실패</span>
    <button type="button" data-drugstore-image-retry aria-label={`${name} 사진 다시 시도`} onClick={() => {
      setFailed(null);
      setAttempt(value => value + 1);
    }}>재시도</button>
    <a href={src} target="_blank" rel="noopener noreferrer" aria-label={`${name} 원본 이미지 보기`}>원본 보기</a>
  </div>;
  return <Image
    key={attempt}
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
