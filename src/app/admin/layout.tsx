import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">🛡️ Admin</h1>
        <nav className="flex gap-1 rounded-xl bg-slate-200 p-1 text-sm font-semibold">
          <Link className="rounded-lg px-3 py-1.5 hover:bg-white" href="/admin">Overview &amp; reports</Link>
          <Link className="rounded-lg px-3 py-1.5 hover:bg-white" href="/admin/items">Posts</Link>
          <Link className="rounded-lg px-3 py-1.5 hover:bg-white" href="/admin/users">Users</Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
