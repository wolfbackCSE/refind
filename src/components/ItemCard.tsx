import Link from "next/link";
import { categoryInfo, formatDate } from "@/lib/constants";
import type { ItemCardData } from "@/lib/queries";

export function ItemCard({ item, score }: { item: ItemCardData; score?: number }) {
  const cat = categoryInfo(item.category);
  const isLost = item.type === "lost";
  return (
    <Link
      href={`/items/${item.id}`}
      className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {item.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/files/${item.images[0]}`}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className={`grid h-full w-full place-items-center text-5xl ${
              isLost ? "bg-gradient-to-br from-rose-50 to-orange-100" : "bg-gradient-to-br from-emerald-50 to-teal-100"
            }`}
          >
            {cat.icon}
          </div>
        )}
        <span
          className={`badge absolute left-3 top-3 text-white shadow ${isLost ? "bg-rose-600" : "bg-emerald-600"}`}
        >
          {isLost ? "LOST" : "FOUND"}
        </span>
        {item.status === "resolved" && (
          <span className="badge absolute right-3 top-3 bg-slate-900 text-white">Resolved</span>
        )}
        {score !== undefined && (
          <span className="badge absolute bottom-3 right-3 bg-white text-brand-700 shadow">{score}% match</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="line-clamp-1 font-semibold text-slate-900">{item.title}</h3>
        <p className="line-clamp-2 text-sm text-slate-600">{item.description}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-slate-500">
          <span>📍 {item.area}, {item.district}</span>
          <span>🗓 {formatDate(item.eventDate)}</span>
        </div>
        <span className="mt-1 text-xs font-medium text-slate-500">{cat.icon} {cat.name}</span>
      </div>
    </Link>
  );
}
