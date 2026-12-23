"use client";
import variants from "@/data/imageVariants.json";
import { imageWidth, publicImageSource } from "@/lib/imageSource";

const localVariants = variants as Record<string, Record<string, string>>;
export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  const target = imageWidth(width);
  const local = localVariants[src]?.[String(target)];
  if (local) return local;
  if (/\.gif(?:\?|$)/i.test(src)) return src;
  const source = publicImageSource(src, process.env.NEXT_PUBLIC_SUPABASE_URL);
  return source ? "/api/images?" + new URLSearchParams({ src: source, w: String(target) }) : src;
}
