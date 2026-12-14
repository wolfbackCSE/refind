import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { items, reports, users } from "@/db/schema";
import { timeAgo } from "@/lib/constants";
import { getAdminStats } from "@/lib/queries";
import { resolveReportAction } from "@/actions/admin";

export const metadata: Metadata = { title: "Admin dashboard" };

export default async function AdminPage() {
  const stats = await getAdminStats();
  const open = await db
    .select({ report: reports, item: items, reporter: users.name })
    .from(reports)
    .innerJoin(items, eq(items.id, reports.itemId))
    .innerJoin(users, eq(users.id, reports.reporterId))
    .where(eq(reports.status, "open"))
    .orderBy(desc(reports.createdAt));

  return (
    <>
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          ["Total posts", stats.items.total],
          ["Hidden posts", stats.items.hidden],
          ["Resolved", stats.items.resolved],
          ["Users", stats.users.total],
          ["Banned users", stats.users.banned],
          ["Open reports", stats.openReports],
          ["Pending claims", stats.pendingClaims],
        ].map(([l, n]) => (
          <div key={l as string} className="card p-4">
            <div className="text-2xl font-extrabold text-brand-700">{n}</div>
            <div className="text-sm text-slate-500">{l}</div>
          </div>
        ))}
      </div>

      <h2 className="mb-3 text-xl font-bold">Open reports</h2>
      {open.length === 0 ? (
        <p className="card p-6 text-slate-500">No open reports 🎉</p>
      ) : (
        <div className="space-y-3">
          {open.map(({ report, item, reporter }) => (
            <div key={report.id} className="card flex flex-wrap items-start gap-4 p-4">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  <Link className="text-brand-700 hover:underline" href={`/items/${item.id}`}>{item.title}</Link>{" "}
                  <span className={`badge ${item.moderation === "hidden" ? "bg-slate-200 text-slate-700" : "bg-emerald-100 text-emerald-700"}`}>{item.moderation}</span>
                </p>
                <p className="text-sm text-slate-700"><strong>{report.reason}</strong>{report.details ? ` — ${report.details}` : ""}</p>
                <p className="text-xs text-slate-400">Reported by {reporter} · {timeAgo(report.createdAt)}</p>
              </div>
              <form action={resolveReportAction} className="flex flex-wrap gap-2">
                <input type="hidden" name="reportId" value={report.id} />
                <button name="decision" value="hide" className="btn-danger btn-sm" type="submit">Hide post</button>
                <button name="decision" value="resolve" className="btn-outline btn-sm" type="submit">Mark handled</button>
                <button name="decision" value="dismiss" className="btn-outline btn-sm" type="submit">Dismiss</button>
              </form>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
