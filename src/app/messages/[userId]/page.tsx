import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { and, asc, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { items, messages, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/constants";
import { MessageForm } from "@/components/ActionForms";

export const metadata: Metadata = { title: "Conversation" };
export const dynamic = "force-dynamic";

export default async function ThreadPage({
  params,
  searchParams,
}: {
  params: Promise<{ userId: string }>;
  searchParams: Promise<{ item?: string }>;
}) {
  const me = await requireUser();
  const otherId = Number((await params).userId);
  if (!Number.isInteger(otherId) || otherId <= 0) notFound();
  if (otherId === me.id) redirect("/messages");
  const itemId = Number((await searchParams).item) || null;

  const [other] = await db.select({ id: users.id, name: users.name }).from(users).where(eq(users.id, otherId)).limit(1);
  if (!other) notFound();
  const [item] = itemId
    ? await db.select({ id: items.id, title: items.title }).from(items).where(eq(items.id, itemId)).limit(1)
    : [];

  // mark incoming as read
  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(and(eq(messages.senderId, otherId), eq(messages.recipientId, me.id), isNull(messages.readAt)));

  const thread = await db
    .select()
    .from(messages)
    .where(
      or(
        and(eq(messages.senderId, me.id), eq(messages.recipientId, otherId)),
        and(eq(messages.senderId, otherId), eq(messages.recipientId, me.id)),
      ),
    )
    .orderBy(asc(messages.createdAt))
    .limit(300);

  return (
    <div className="container-page max-w-3xl py-8 sm:py-10">
      <Link href="/messages" className="text-sm text-slate-500 hover:text-slate-800">← All messages</Link>
      <div className="card mt-3 overflow-hidden">
        <div className="border-b border-slate-100 p-4">
          <h1 className="text-lg font-bold">{other.name}</h1>
          {item && (
            <p className="text-sm text-slate-500">
              About: <Link className="font-medium text-brand-700" href={`/items/${item.id}`}>{item.title}</Link>
            </p>
          )}
        </div>
        <div className="flex min-h-64 flex-col gap-2 bg-slate-50 p-4">
          {thread.length === 0 && <p className="m-auto text-sm text-slate-400">Say hello 👋 — never share passwords or pay money to claim an item.</p>}
          {thread.map((m) => {
            const mine = m.senderId === me.id;
            return (
              <div key={m.id} className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "ml-auto bg-brand-600 text-white" : "bg-white text-slate-800 shadow-sm"}`}>
                <p className="whitespace-pre-line break-words">{m.body}</p>
                <p className={`mt-0.5 text-[10px] ${mine ? "text-indigo-200" : "text-slate-400"}`}>{timeAgo(m.createdAt)}</p>
              </div>
            );
          })}
        </div>
        <div className="border-t border-slate-100 p-4">
          <MessageForm toUserId={otherId} itemId={item?.id ?? null} />
        </div>
      </div>
    </div>
  );
}
