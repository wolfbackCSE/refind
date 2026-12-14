import Link from "next/link";
import { and, count, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { messages, notifications } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/actions/auth";

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}

const link = "rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900";

export async function Navbar() {
  const user = await getCurrentUser();
  let unreadNotes = 0;
  let unreadMsgs = 0;
  if (user) {
    const [n] = await db
      .select({ c: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, user.id), isNull(notifications.readAt)));
    const [m] = await db
      .select({ c: count() })
      .from(messages)
      .where(and(eq(messages.recipientId, user.id), isNull(messages.readAt)));
    unreadNotes = n.c;
    unreadMsgs = m.c;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white">🔍</span>
          Re<span className="text-brand-600">Find</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <Link className={link} href="/lost">Lost items</Link>
          <Link className={link} href="/found">Found items</Link>
          <Link className={link} href="/search">Search</Link>
          {user && (
            <>
              <Link className={link} href="/dashboard">Dashboard</Link>
              <Link className={link} href="/messages">Messages<Badge n={unreadMsgs} /></Link>
              <Link className={link} href="/notifications">Alerts<Badge n={unreadNotes} /></Link>
              {user.role === "admin" && <Link className={link} href="/admin">Admin</Link>}
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link href="/post/lost" className="btn-primary btn-sm hidden sm:inline-flex">+ Post item</Link>
              <form action={logoutAction}>
                <button className="btn-outline btn-sm" type="submit">Log out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-outline btn-sm">Log in</Link>
              <Link href="/register" className="btn-primary btn-sm">Sign up</Link>
            </>
          )}
        </div>
      </div>

      {/* mobile nav */}
      <nav className="container-page flex gap-1 overflow-x-auto pb-2 md:hidden">
        <Link className={link} href="/lost">Lost</Link>
        <Link className={link} href="/found">Found</Link>
        <Link className={link} href="/search">Search</Link>
        {user ? (
          <>
            <Link className={link} href="/post/lost">Post</Link>
            <Link className={link} href="/dashboard">Dashboard</Link>
            <Link className={link} href="/messages">Messages<Badge n={unreadMsgs} /></Link>
            <Link className={link} href="/notifications">Alerts<Badge n={unreadNotes} /></Link>
            {user.role === "admin" && <Link className={link} href="/admin">Admin</Link>}
          </>
        ) : null}
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="container-page flex flex-col items-center justify-between gap-3 py-8 text-sm text-slate-500 sm:flex-row">
        <p>
          <strong className="text-slate-800">ReFind</strong> — Find What You Lost. Return What You Found.
        </p>
        <p>© {new Date().getFullYear()} ReFind. Map data © OpenStreetMap contributors.</p>
      </div>
    </footer>
  );
}
