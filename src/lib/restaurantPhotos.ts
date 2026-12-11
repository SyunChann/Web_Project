// Overseas restaurant photos use stored files, never Google Places photo URLs.
export function storedRestaurantPhoto(value?: string | null): string | null {
  const src = value?.trim();
  if (!src) return null;
  if (src.startsWith("/") && !src.startsWith("//") && !/[\\\u0000-\u001f]/.test(src)) return src;
  try {
    const url = new URL(src);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password
      || host === "google.com" || host.endsWith(".google.com")
      || host === "googleapis.com" || host.endsWith(".googleapis.com")
      || host === "googleusercontent.com" || host.endsWith(".googleusercontent.com")
      || host === "ggpht.com" || host.endsWith(".ggpht.com")) return null;
    return src;
  } catch { return null; }
}
