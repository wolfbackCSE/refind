/**
 * ReFind smart matching engine (rule based, pure functions, no I/O).
 *
 * Weights:  category 25% | name 20% | location 25% | date 15% | description 15%
 */
export const WEIGHTS = {
  category: 25,
  name: 20,
  location: 25,
  date: 15,
  description: 15,
} as const;

export type MatchInput = {
  category: string;
  title: string;
  description: string;
  division: string;
  district: string;
  area: string;
  specificLocation: string | null;
  lat: number | null;
  lng: number | null;
  eventDate: string; // YYYY-MM-DD
};

export type MatchBreakdown = {
  category: number; // each 0..1
  name: number;
  location: number;
  date: number;
  description: number;
};

export type MatchResult = { score: number; breakdown: MatchBreakdown };

/** Categories that people commonly confuse; give partial credit. */
const RELATED: string[][] = [
  ["wallets", "documents"],
  ["phones", "electronics"],
  ["bags", "clothing"],
  ["jewelry", "wallets"],
];

const STOP = new Set(
  "a an the and or of in on at to for with my our your is was are were it its this that i we he she they have has had been near from by as be there then very some any lost found item".split(" "),
);

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function tokens(s: string): string[] {
  return norm(s)
    .split(" ")
    .filter((t) => t.length > 1 && !STOP.has(t))
    .map((t) => (t.length > 3 && t.endsWith("s") ? t.slice(0, -1) : t));
}

function bigrams(s: string): Map<string, number> {
  const m = new Map<string, number>();
  const n = norm(s).replace(/\s/g, "");
  for (let i = 0; i < n.length - 1; i++) {
    const g = n.slice(i, i + 2);
    m.set(g, (m.get(g) ?? 0) + 1);
  }
  return m;
}

/** Sørensen–Dice coefficient on character bigrams (tolerates typos / word forms). */
function dice(a: string, b: string): number {
  const A = bigrams(a);
  const B = bigrams(b);
  let sizeA = 0;
  let sizeB = 0;
  let overlap = 0;
  A.forEach((v) => (sizeA += v));
  B.forEach((v) => (sizeB += v));
  if (!sizeA || !sizeB) return 0;
  A.forEach((v, k) => {
    overlap += Math.min(v, B.get(k) ?? 0);
  });
  return (2 * overlap) / (sizeA + sizeB);
}

function jaccard(a: string[], b: string[]): number {
  const A = new Set(a);
  const B = new Set(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  A.forEach((t) => B.has(t) && inter++);
  return inter / (A.size + B.size - inter);
}

function cosine(a: string[], b: string[]): number {
  const fa = new Map<string, number>();
  const fb = new Map<string, number>();
  a.forEach((t) => fa.set(t, (fa.get(t) ?? 0) + 1));
  b.forEach((t) => fb.set(t, (fb.get(t) ?? 0) + 1));
  let dot = 0;
  let na = 0;
  let nb = 0;
  fa.forEach((v, k) => {
    dot += v * (fb.get(k) ?? 0);
    na += v * v;
  });
  fb.forEach((v) => (nb += v * v));
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

export function categoryScore(a: string, b: string): number {
  if (a === b) return 1;
  return RELATED.some((g) => g.includes(a) && g.includes(b)) ? 0.4 : 0;
}

export function nameScore(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  const tokenScore = jaccard(ta, tb);
  const fuzzy = dice(a, b);
  return Math.min(1, 0.5 * tokenScore + 0.5 * fuzzy + (tokenScore >= 0.5 ? 0.1 : 0));
}

export function descriptionScore(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  if (!ta.length || !tb.length) return 0;
  return Math.min(1, cosine(ta, tb) * 1.15);
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export function locationScore(a: MatchInput, b: MatchInput): number {
  // Administrative hierarchy score
  let hier = 0;
  if (a.division === b.division) {
    hier = 0.2;
    if (a.district === b.district) {
      hier = 0.5;
      if (norm(a.area) === norm(b.area)) {
        const spec = a.specificLocation && b.specificLocation ? dice(a.specificLocation, b.specificLocation) : 0;
        hier = 0.8 + 0.2 * spec;
      }
    }
  }
  // GPS score (only if both pins exist)
  if (a.lat != null && a.lng != null && b.lat != null && b.lng != null) {
    const km = haversineKm(a.lat, a.lng, b.lat, b.lng);
    const geo = km <= 0.5 ? 1 : km <= 2 ? 0.85 : km <= 5 ? 0.65 : km <= 15 ? 0.4 : km <= 50 ? 0.2 : 0;
    return (geo + hier) / 2;
  }
  return hier;
}

export function dateScore(lostDate: string, foundDate: string): number {
  const d = Math.round(
    (new Date(foundDate + "T00:00:00Z").getTime() - new Date(lostDate + "T00:00:00Z").getTime()) / 86400000,
  );
  if (d < 0) return d >= -1 ? 0.6 : 0; // found before it was lost is implausible
  if (d <= 1) return 1;
  if (d <= 3) return 0.85;
  if (d <= 7) return 0.65;
  if (d <= 14) return 0.4;
  if (d <= 30) return 0.2;
  return 0;
}

/** Score a lost post against a found post (order is detected from `type`). */
export function computeMatch(
  a: MatchInput & { type: string },
  b: MatchInput & { type: string },
): MatchResult {
  const lost = a.type === "lost" ? a : b;
  const found = a.type === "lost" ? b : a;
  const breakdown: MatchBreakdown = {
    category: categoryScore(lost.category, found.category),
    name: nameScore(lost.title, found.title),
    location: locationScore(lost, found),
    date: dateScore(lost.eventDate, found.eventDate),
    description: descriptionScore(lost.description, found.description),
  };
  const score = Math.round(
    breakdown.category * WEIGHTS.category +
      breakdown.name * WEIGHTS.name +
      breakdown.location * WEIGHTS.location +
      breakdown.date * WEIGHTS.date +
      breakdown.description * WEIGHTS.description,
  );
  return { score: Math.max(0, Math.min(100, score)), breakdown };
}

export const MATCH_MIN_SCORE = 40;
export const MATCH_NOTIFY_SCORE = 60;
