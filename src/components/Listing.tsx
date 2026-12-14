import Link from "next/link";
import { CATEGORIES } from "@/lib/constants";
import { searchItems } from "@/lib/queries";
import { ItemCard } from "@/components/ItemCard";
import { LocationFields } from "@/components/LocationFields";

type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function Listing({
  basePath,
  fixedType,
  title,
  subtitle,
  params,
}: {
  basePath: string;
  fixedType?: "lost" | "found";
  title: string;
  subtitle: string;
  params: Params;
}) {
  const f = {
    q: one(params.q),
    type: fixedType ?? one(params.type),
    category: one(params.category),
    division: one(params.division),
    district: one(params.district),
    from: one(params.from),
    to: one(params.to),
    withPhotos: one(params.photos) === "1",
    status: one(params.status) === "all" ? ("all" as const) : ("open" as const),
    page: Number(one(params.page)) || 1,
  };
  const result = await searchItems(f);

  const qs = (page: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      const val = one(v);
      if (val && k !== "page") p.set(k, val);
    }
    p.set("page", String(page));
    return `${basePath}?${p.toString()}`;
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        <p className="mt-1 text-slate-600">{subtitle}</p>
      </div>

      <form method="get" action={basePath} className="card mb-8 space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input name="q" defaultValue={f.q} className="input" placeholder="Search by keyword — wallet, keys, iPhone, Dhanmondi…" />
          <button className="btn-primary sm:w-40" type="submit">Search</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {!fixedType && (
            <div>
              <label className="label" htmlFor="type">Type</label>
              <select id="type" name="type" className="input" defaultValue={f.type}>
                <option value="">Lost & Found</option>
                <option value="lost">Lost only</option>
                <option value="found">Found only</option>
              </select>
            </div>
          )}
          <div>
            <label className="label" htmlFor="category">Category</label>
            <select id="category" name="category" className="input" defaultValue={f.category}>
              <option value="">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.icon} {c.name}</option>
              ))}
            </select>
          </div>
          <LocationFields mode="filter" division={f.division} district={f.district} />
          <div>
            <label className="label" htmlFor="from">Date from</label>
            <input id="from" name="from" type="date" className="input" defaultValue={f.from} />
          </div>
          <div>
            <label className="label" htmlFor="to">Date to</label>
            <input id="to" name="to" type="date" className="input" defaultValue={f.to} />
          </div>
          <div className="flex flex-col justify-end gap-2 pb-2 text-sm text-slate-700">
            <label className="flex items-center gap-2"><input type="checkbox" name="photos" value="1" defaultChecked={f.withPhotos} /> With photos only</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="status" value="all" defaultChecked={f.status === "all"} /> Include resolved</label>
          </div>
        </div>
        <div className="flex justify-end">
          <Link href={basePath} className="text-sm text-slate-500 hover:text-slate-800">Reset filters</Link>
        </div>
      </form>

      <p className="mb-4 text-sm text-slate-500">{result.total} result{result.total === 1 ? "" : "s"}</p>

      {result.items.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="text-4xl">🔎</div>
          <h2 className="mt-3 text-lg font-bold">Nothing found</h2>
          <p className="mt-1 text-slate-600">Try fewer filters or a broader area — or post it yourself and let ReFind match it for you.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/post/lost" className="btn-danger">Report lost item</Link>
            <Link href="/post/found" className="btn-success">Post found item</Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {result.items.map((it) => (
            <ItemCard key={it.id} item={it} />
          ))}
        </div>
      )}

      {result.pages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3 text-sm">
          {result.page > 1 && <Link className="btn-outline btn-sm" href={qs(result.page - 1)}>← Previous</Link>}
          <span className="text-slate-500">Page {result.page} of {result.pages}</span>
          {result.page < result.pages && <Link className="btn-outline btn-sm" href={qs(result.page + 1)}>Next →</Link>}
        </div>
      )}
    </div>
  );
}
