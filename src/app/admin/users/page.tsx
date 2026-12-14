import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/constants";
import { setUserStatusAction } from "@/actions/admin";

export const metadata: Metadata = { title: "Manage users" };

export default async function AdminUsersPage() {
  const me = await getCurrentUser();
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, status: users.status, createdAt: users.createdAt })
    .from(users)
    .orderBy(desc(users.createdAt))
    .limit(300);

  return (
    <>
      <h2 className="mb-3 text-xl font-bold">Users</h2>
      <div className="card divide-y divide-slate-100">
        {rows.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{u.name} {u.role === "admin" && <span className="badge bg-brand-100 text-brand-700">admin</span>}</p>
              <p className="text-xs text-slate-500">{u.email} · joined {formatDate(u.createdAt)}</p>
            </div>
            <span className={`badge ${u.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>{u.status}</span>
            {u.id !== me?.id && u.role !== "admin" && (
              <form action={setUserStatusAction}>
                <input type="hidden" name="userId" value={u.id} />
                <button name="status" value={u.status === "active" ? "banned" : "active"} className="btn-outline btn-sm" type="submit">
                  {u.status === "active" ? "Ban" : "Unban"}
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
