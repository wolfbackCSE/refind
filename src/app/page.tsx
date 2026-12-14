import Link from "next/link";
import { CATEGORIES } from "@/lib/constants";
import { DIVISION_NAMES } from "@/lib/locations";
import { ensureSeed } from "@/lib/seed";
import { getStats, searchItems } from "@/lib/queries";
import { ItemCard } from "@/components/ItemCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await ensureSeed();
  const [stats, lost, found] = await Promise.all([
    getStats(),
    searchItems({ type: "lost" }),
    searchItems({ type: "found" }),
  ]);

  return (
    <>
      <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white">
        <div className="container-page py-14 sm:py-20">
          <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            Lost & Found, made smart
          </p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
            Find What You Lost.
            <br />
            <span className="text-amber-300">Return What You Found.</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-indigo-100">
            Report a lost belonging or post something you found. ReFind matches posts by category, name, location,
            date and description — and lets owners verify before returning.
          </p>

          <form action="/search" method="get" className="mt-8 rounded-2xl bg-white p-3 text-slate-900 shadow-xl">
            <div className="flex flex-col gap-2 md:flex-row">
              <input
                name="q"
                className="input md:flex-[2]"
                placeholder="What are you looking for? e.g. black wallet, iPhone, keys…"
                aria-label="Search keyword"
              />
              <select name="category" className="input md:flex-1" aria-label="Category" defaultValue="">
                <option value="">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
              <select name="division" className="input md:flex-1" aria-label="Division" defaultValue="">
                <option value="">Anywhere</option>
                {DIVISION_NAMES.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
              <button className="btn-primary md:px-8" type="submit">Search</button>
            </div>
          </form>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/post/lost" className="btn bg-rose-500 text-white hover:bg-rose-600">😟 I lost something</Link>
            <Link href="/post/found" className="btn bg-emerald-500 text-white hover:bg-emerald-600">🙌 I found something</Link>
          </div>
        </div>
      </section>

      <section className="container-page -mt-8">
        <div className="card grid grid-cols-2 gap-4 p-5 text-center sm:grid-cols-4">
          {[
            ["Lost reports", stats.lost],
            ["Found items", stats.found],
            ["Reunited", stats.resolved],
            ["Members", stats.users],
          ].map(([label, n]) => (
            <div key={label as string}>
              <div className="text-2xl font-extrabold text-brand-700 sm:text-3xl">{n}</div>
              <div className="text-sm text-slate-500">{label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page mt-12">
        <h2 className="mb-4 text-xl font-bold">Browse by category</h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/search?category=${c.slug}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:border-brand-500 hover:text-brand-700">
              {c.icon} {c.name}
            </Link>
          ))}
        </div>
      </section>

      {[
        { title: "Recently lost", href: "/lost", data: lost.items, color: "text-rose-600" },
        { title: "Recently found", href: "/found", data: found.items, color: "text-emerald-600" },
      ].map((s) => (
        <section key={s.title} className="container-page mt-12">
          <div className="mb-4 flex items-end justify-between">
            <h2 className={`text-xl font-bold ${s.color}`}>{s.title}</h2>
            <Link href={s.href} className="text-sm font-semibold text-brand-700 hover:underline">View all →</Link>
          </div>
          {s.data.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {s.data.slice(0, 4).map((it) => (
                <ItemCard key={it.id} item={it} />
              ))}
            </div>
          ) : (
            <p className="card p-6 text-slate-500">No posts yet.</p>
          )}
        </section>
      ))}

      <section className="container-page mt-16">
        <h2 className="mb-6 text-center text-2xl font-extrabold">How ReFind works</h2>
        <div className="grid gap-5 md:grid-cols-4">
          {[
            ["📝", "Post", "Describe the item, pin the location and add photos."],
            ["🧠", "Match", "Our engine scores posts and shows % possible matches."],
            ["🔐", "Verify", "Owners answer a private question to prove ownership."],
            ["🤝", "Return", "Chat safely, arrange the handover, mark as resolved."],
          ].map(([icon, t, d], i) => (
            <div key={t} className="card p-5">
              <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-2xl">{icon}</div>
              <h3 className="font-bold">{i + 1}. {t}</h3>
              <p className="mt-1 text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
