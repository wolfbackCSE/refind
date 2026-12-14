import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { items, users } from "@/db/schema";
import { timeAgo } from "@/lib/constants";
import { moderateItemAction } from "@/actions/admin";
import { deleteItemAction } from "@/actions/items";

export const metadata: Metadata = { title: "Moderate posts" };

export default async function AdminItemsPage() {
  const rows = await db
    .select({ item: items, owner: users.name })
    .from(items)
    .innerJoin(users, eq(users.id, items.userId))
    .orderBy(desc(items.createdAt))
    .limit(200);

  return (
    <>
      <h2 className="mb-3 text-xl font-bold">All posts</h2>
      <div className="card divide-y divide-slate-100">
        {rows.map(({ item, owner }) => (
          <div key={item.id} className="flex flex-wrap items-center gap-3 p-4">
            <span className={`badge text-white ${item.type === "lost" ? "bg-rose-600" : "bg-emerald-600"}`}>{item.type.toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <Link href={`/items/${item.id}`} className="block truncate font-semibold hover:underline">{item.title}</Link>
              <p className="text-xs text-slate-500">by {owner} · {item.district} · {timeAgo(item.createdAt)} · {item.status}</p>
            </div>
            <span className={`badge ${item.moderation === "hidden" ? "bg-slate-200 text-slate-700" : "bg-emerald-100 text-emerald-700"}`}>{item.moderation}</span>
            <form action={moderateItemAction}>
              <input type="hidden" name="itemId" value={item.id} />
              <button name="action" value={item.moderation === "hidden" ? "restore" : "hide"} className="btn-outline btn-sm" type="submit">
                {item.moderation === "hidden" ? "Restore" : "Hide"}
              </button>
            </form>
            <form action={deleteItemAction}>
              <input type="hidden" name="itemId" value={item.id} />
              <button className="btn-outline btn-sm !text-rose-600" type="submit">Delete</button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
