import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { claims, items } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDate, timeAgo } from "@/lib/constants";
import { findMatches } from "@/lib/queries";
import { ItemCard } from "@/components/ItemCard";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();

  const mine = await db
    .select({
      item: items,
      pending: sql<number>`(select count(*)::int from ${claims} where ${claims.itemId} = ${items.id} and ${claims.status} = 'pending')`,
    })
    .from(items)
    .where(eq(items.userId, user.id))
    .orderBy(desc(items.createdAt));

  const myClaims = await db
    .select({ claim: claims, item: items })
    .from(claims)
    .innerJoin(items, eq(items.id, claims.itemId))
    .where(eq(claims.claimantId, user.id))
    .orderBy(desc(claims.createdAt));

  const openMine = mine.filter((m) => m.item.status === "open" && m.item.moderation === "active").slice(0, 5);
  const matchLists = await Promise.all(openMine.map(async (m) => ({ item: m.item, matches: await findMatches(m.item, 2, 50) })));
  const withMatches = matchLists.filter((m) => m.matches.length);

  const pendingTotal = mine.reduce((s, m) => s + m.pending, 0);

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Hi, {user.name.split(" ")[0]} 👋</h1>
          <p className="text-slate-600">Manage your posts, requests and matches.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/post/lost" className="btn-danger">Report lost</Link>
          <Link href="/post/found" className="btn-success">Post found</Link>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["My posts", mine.length],
          ["Open", mine.filter((m) => m.item.status === "open").length],
          ["Pending requests", pendingTotal],
          ["Resolved", mine.filter((m) => m.item.status === "resolved").length],
        ].map(([l, n]) => (
          <div key={l as string} className="card p-4">
            <div className="text-2xl font-extrabold text-brand-700">{n}</div>
            <div className="text-sm text-slate-500">{l}</div>
          </div>
        ))}
      </div>

      {withMatches.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-xl font-bold">✨ Suggested matches</h2>
          <div className="space-y-6">
            {withMatches.map(({ item, matches }) => (
              <div key={item.id}>
                <p className="mb-2 text-sm text-slate-600">
                  For your {item.type} post <Link className="font-semibold text-brand-700" href={`/items/${item.id}`}>{item.title}</Link>
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {matches.map((m) => (
                    <ItemCard key={m.item.id} item={m.item} score={m.score} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mb-10">
        <h2 className="mb-3 text-xl font-bold">My posts</h2>
        {mine.length === 0 ? (
          <p className="card p-6 text-slate-500">You haven&apos;t posted anything yet.</p>
        ) : (
          <div className="card divide-y divide-slate-100">
            {mine.map(({ item, pending }) => (
              <Link key={item.id} href={`/items/${item.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-slate-50">
                <span className={`badge text-white ${item.type === "lost" ? "bg-rose-600" : "bg-emerald-600"}`}>{item.type.toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.area}, {item.district} · {formatDate(item.eventDate)}</p>
                </div>
                {pending > 0 && <span className="badge bg-amber-100 text-amber-800">{pending} pending</span>}
                {item.moderation === "hidden" && <span className="badge bg-slate-200 text-slate-700">Hidden</span>}
                <span className={`badge ${item.status === "open" ? "bg-sky-100 text-sky-700" : "bg-slate-900 text-white"}`}>{item.status}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">My requests</h2>
        {myClaims.length === 0 ? (
          <p className="card p-6 text-slate-500">Claims and &ldquo;I found this&rdquo; requests you send will appear here.</p>
        ) : (
          <div className="card divide-y divide-slate-100">
            {myClaims.map(({ claim, item }) => (
              <Link key={claim.id} href={`/items/${item.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{item.title}</p>
                  <p className="text-xs text-slate-500">Sent {timeAgo(claim.createdAt)}</p>
                </div>
                <span className={`badge ${claim.status === "approved" ? "bg-emerald-100 text-emerald-800" : claim.status === "pending" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
                  {claim.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
