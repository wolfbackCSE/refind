export const CATEGORIES = [
  { slug: "wallets", name: "Wallets & Money", icon: "👛" },
  { slug: "phones", name: "Phones & Tablets", icon: "📱" },
  { slug: "bags", name: "Bags & Luggage", icon: "🎒" },
  { slug: "keys", name: "Keys", icon: "🔑" },
  { slug: "documents", name: "IDs & Documents", icon: "🪪" },
  { slug: "electronics", name: "Electronics", icon: "💻" },
  { slug: "jewelry", name: "Jewelry & Watches", icon: "⌚" },
  { slug: "clothing", name: "Clothing & Accessories", icon: "🧥" },
  { slug: "pets", name: "Pets", icon: "🐾" },
  { slug: "other", name: "Other", icon: "📦" },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]["slug"];

export const CATEGORY_SLUGS: string[] = CATEGORIES.map((c) => c.slug);

export function categoryInfo(slug: string) {
  return CATEGORIES.find((c) => c.slug === slug) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const REPORT_REASONS = [
  "Spam or fake post",
  "Inappropriate content",
  "Scam or suspicious activity",
  "Duplicate post",
  "Contains personal information",
  "Other",
] as const;

export const MAX_IMAGES = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function formatDate(d: string | Date) {
  const date = typeof d === "string" ? new Date(d + (d.length === 10 ? "T00:00:00" : "")) : d;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function timeAgo(d: Date) {
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return formatDate(d);
}
