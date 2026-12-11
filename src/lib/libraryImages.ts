import images from "@/data/libraryImages.json";
const paths = images as Record<string, string>;
export function libraryImage(id: string): string | null {
  const path = paths[id];
  return path && /^\/library-images\/[a-z0-9-]+\.(?:jpe?g|png|webp|avif|gif)$/.test(path) ? path : null;
}
