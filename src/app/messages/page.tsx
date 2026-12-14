import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import { messages, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/constants";

export const metadata: Metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(messages)
    .where(or(eq(messages.senderId, user.id), eq(messages.recipientId, user.id)))
    .orderBy(desc(messages.createdAt))
    .limit(500);

  const convos = new Map<number, { last: (typeof rows)[number]; unread: number }>();
  for (const m of rows) {
    const other = m.senderId === user.id ? m.recipientId : m.senderId;
    const c = convos.get(other) ?? { last: m, unread: 0 };
    if (m.recipientId === user.id && !m.readAt) c.unread++;
    convos.set(other, c);
  }
  const ids = [...convos.keys()];
  const people = ids.length ? await db.select({ id: users.id, name: users.name }).from(users).where(inArray(users.id, ids)) : [];
  const nameOf = new Map(people.map((p) => [p.id, p.name]));

  return (
    <div className="container-page max-w-3xl py-8 sm:py-10">
      <h1 className="mb-5 text-2xl font-extrabold">Messages</h1>
      {convos.size === 0 ? (
        <p className="card p-8 text-center text-slate-500">
          No conversations yet. Open an item and tap &ldquo;Message&rdquo; to contact its owner.
        </p>
      ) : (
        <div className="card divide-y divide-slate-100">
          {[...convos.entries()].map(([otherId, c]) => (
            <Link key={otherId} href={`/messages/${otherId}${c.last.itemId ? `?item=${c.last.itemId}` : ""}`} className="flex items-center gap-3 p-4 hover:bg-slate-50">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">
                {(nameOf.get(otherId) ?? "?").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{nameOf.get(otherId) ?? "Unknown user"}</p>
                <p className="truncate text-sm text-slate-500">{c.last.senderId === user.id ? "You: " : ""}{c.last.body}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">{timeAgo(c.last.createdAt)}</p>
                {c.unread > 0 && <span className="badge mt-1 bg-rose-500 text-white">{c.unread}</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
