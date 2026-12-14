import "server-only";
import { and, desc, eq, gte, ilike, inArray, lte, ne, or, sql, count, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { itemImages, items, users, claims, reports, type Item } from "@/db/schema";
import { computeMatch, MATCH_MIN_SCORE, type MatchBreakdown } from "@/lib/matching";

export type ItemCardData = Item & { images: string[] };

export async function attachImages(rows: Item[]): Promise<ItemCardData[]> {
  if (!rows.length) return [];
  const imgs = await db
    .select()
    .from(itemImages)
    .where(inArray(itemImages.itemId, rows.map((r) => r.id)))
    .orderBy(itemImages.id);
  const map = new Map<number, string[]>();
  for (const i of imgs) map.set(i.itemId, [...(map.get(i.itemId) ?? []), i.filename]);
  return rows.map((r) => ({ ...r, images: map.get(r.id) ?? [] }));
}

export type SearchFilters = {
  q?: string;
  type?: string;
  category?: string;
  division?: string;
  district?: string;
  from?: string;
  to?: string;
  withPhotos?: boolean;
  status?: "open" | "all";
  page?: number;
};

export const PAGE_SIZE = 12;

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

export async function searchItems(f: SearchFilters) {
  const where: SQL[] = [eq(items.moderation, "active")];
  if (f.type === "lost" || f.type === "found") where.push(eq(items.type, f.type));
  if (f.status !== "all") where.push(eq(items.status, "open"));
  if (f.category) where.push(eq(items.category, f.category));
  if (f.division) where.push(eq(items.division, f.division));
  if (f.district) where.push(eq(items.district, f.district));
  if (f.from && isoDate.test(f.from)) where.push(gte(items.eventDate, f.from));
  if (f.to && isoDate.test(f.to)) where.push(lte(items.eventDate, f.to));
  if (f.withPhotos) where.push(sql`exists (select 1 from ${itemImages} where ${itemImages.itemId} = ${items.id})`);

  let relevance: SQL = sql`0`;
  const terms = (f.q ?? "")
    .toLowerCase()
    .replace(/[%_\\]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1)
    .slice(0, 6);
  if (terms.length) {
    const ors: SQL[] = [];
    const parts: SQL[] = [];
    for (const t of terms) {
      const p = `%${t}%`;
      ors.push(
        ilike(items.title, p),
        ilike(items.description, p),
        ilike(items.area, p),
        ilike(items.district, p),
        ilike(items.specificLocation, p),
      );
      parts.push(
        sql`(case when ${items.title} ilike ${p} then 3 else 0 end + case when ${items.area} ilike ${p} or ${items.specificLocation} ilike ${p} then 2 else 0 end + case when ${items.description} ilike ${p} then 1 else 0 end)`,
      );
    }
    where.push(or(...ors)!);
    relevance = sql.join(parts, sql` + `);
  }

  const page = Math.max(1, f.page ?? 1);
  const [{ total }] = await db.select({ total: count() }).from(items).where(and(...where));
  const rows = await db
    .select()
    .from(items)
    .where(and(...where))
    .orderBy(terms.length ? desc(relevance) : desc(items.createdAt), desc(items.createdAt))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { items: await attachImages(rows), total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export type MatchedItem = { item: ItemCardData; score: number; breakdown: MatchBreakdown };

/** Compare an item with open posts of the opposite type and rank them. */
export async function findMatches(item: Item, limit = 6, minScore = MATCH_MIN_SCORE): Promise<MatchedItem[]> {
  const opposite = item.type === "lost" ? "found" : "lost";
  const candidates = await db
    .select()
    .from(items)
    .where(
      and(
        eq(items.type, opposite),
        eq(items.status, "open"),
        eq(items.moderation, "active"),
        ne(items.userId, item.userId),
      ),
    )
    .orderBy(desc(items.createdAt))
    .limit(400);

  const scored = candidates
    .map((c) => ({ c, m: computeMatch(item, c) }))
    .filter((x) => x.m.score >= minScore)
    .sort((a, b) => b.m.score - a.m.score)
    .slice(0, limit);
  const withImages = await attachImages(scored.map((s) => s.c));
  return scored.map((s, i) => ({ item: withImages[i], score: s.m.score, breakdown: s.m.breakdown }));
}

export async function getItem(id: number) {
  const [row] = await db
    .select({ item: items, ownerName: users.name, ownerStatus: users.status })
    .from(items)
    .innerJoin(users, eq(users.id, items.userId))
    .where(eq(items.id, id))
    .limit(1);
  if (!row) return null;
  const imgs = await db.select().from(itemImages).where(eq(itemImages.itemId, id)).orderBy(itemImages.id);
  return { ...row.item, ownerName: row.ownerName, images: imgs.map((i) => i.filename) };
}

export async function getStats() {
  const [r] = await db
    .select({
      lost: sql<number>`count(*) filter (where ${items.type} = 'lost')::int`,
      found: sql<number>`count(*) filter (where ${items.type} = 'found')::int`,
      resolved: sql<number>`count(*) filter (where ${items.status} = 'resolved')::int`,
    })
    .from(items)
    .where(eq(items.moderation, "active"));
  const [u] = await db.select({ users: count() }).from(users);
  return { ...r, users: u.users };
}

export async function getAdminStats() {
  const [i] = await db
    .select({
      total: sql<number>`count(*)::int`,
      hidden: sql<number>`count(*) filter (where ${items.moderation} = 'hidden')::int`,
      resolved: sql<number>`count(*) filter (where ${items.status} = 'resolved')::int`,
    })
    .from(items);
  const [u] = await db
    .select({ total: sql<number>`count(*)::int`, banned: sql<number>`count(*) filter (where ${users.status} = 'banned')::int` })
    .from(users);
  const [r] = await db.select({ open: count() }).from(reports).where(eq(reports.status, "open"));
  const [c] = await db.select({ pending: count() }).from(claims).where(eq(claims.status, "pending"));
  return { items: i, users: u, openReports: r.open, pendingClaims: c.pending };
}
