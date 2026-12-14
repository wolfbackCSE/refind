import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/constants";
import { markAllReadAction } from "@/actions/messages";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

const ICONS: Record<string, string> = { match: "✨", claim: "🔐", message: "💬", moderation: "🛡️", system: "🔔" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(100);
  const unread = rows.filter((r) => !r.readAt).length;

  return (
    <div className="container-page max-w-3xl py-8 sm:py-10">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Notifications</h1>
        {unread > 0 && (
          <form action={markAllReadAction}>
            <button className="btn-outline btn-sm" type="submit">Mark all as read ({unread})</button>
          </form>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="card p-8 text-center text-slate-500">You&apos;re all caught up. Matches, claims and messages will show up here.</p>
      ) : (
        <div className="card divide-y divide-slate-100">
          {rows.map((n) => {
            const body = (
              <div className={`flex gap-3 p-4 ${n.readAt ? "" : "bg-brand-50/60"}`}>
                <span className="text-2xl">{ICONS[n.type] ?? "🔔"}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-sm text-slate-600">{n.body}</p>
                  <p className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                </div>
                {!n.readAt && <span className="mt-2 h-2.5 w-2.5 rounded-full bg-brand-600" />}
              </div>
            );
            return n.link ? (
              <Link key={n.id} href={n.link} className="block hover:bg-slate-50">{body}</Link>
            ) : (
              <div key={n.id}>{body}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
