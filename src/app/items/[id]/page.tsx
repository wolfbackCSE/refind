import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { claims, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { categoryInfo, formatDate, timeAgo } from "@/lib/constants";
import { findMatches, getItem } from "@/lib/queries";
import { WEIGHTS } from "@/lib/matching";
import { ItemCard } from "@/components/ItemCard";
import { ItemMap } from "@/components/MapLoader";
import { ClaimForm, ReportForm } from "@/components/ActionForms";
import { decideClaimAction } from "@/actions/claims";
import { deleteItemAction, setItemStatusAction } from "@/actions/items";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const item = Number(id) ? await getItem(Number(id)) : null;
  return { title: item && item.moderation === "active" ? item.title : "Item" };
}

const LABELS: Record<string, string> = {
  category: "Category",
  name: "Name",
  location: "Location",
  date: "Date",
  description: "Description",
};

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: idRaw } = await params;
  const id = Number(idRaw);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const item = await getItem(id);
  if (!item) notFound();

  const user = await getCurrentUser();
  const isOwner = user?.id === item.userId;
  const isAdmin = user?.role === "admin";
  if (item.moderation === "hidden" && !isOwner && !isAdmin) notFound();

  const cat = categoryInfo(item.category);
  const isLost = item.type === "lost";
  const matches = await findMatches(item, 4);

  // claims: owner sees all of them (with claimant info); a visitor sees only their own
  const claimRows = user
    ? await db
        .select({ claim: claims, name: users.name, email: users.email, phone: users.phone })
        .from(claims)
        .innerJoin(users, eq(users.id, claims.claimantId))
        .where(eq(claims.itemId, id))
        .orderBy(desc(claims.createdAt))
    : [];
  const ownClaims = claimRows.filter((c) => c.claim.claimantId === user?.id);
  const approvedOwn = ownClaims.find((c) => c.claim.status === "approved");
  const [owner] = approvedOwn
    ? await db.select({ email: users.email, phone: users.phone }).from(users).where(eq(users.id, item.userId))
    : [];

  return (
    <div className="container-page py-8">
      <Link href={isLost ? "/lost" : "/found"} className="text-sm text-slate-500 hover:text-slate-800">
        ← Back to {isLost ? "lost" : "found"} items
      </Link>

      {item.moderation === "hidden" && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          This post is hidden from the public by a moderator.
        </p>
      )}

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card overflow-hidden">
            {item.images.length ? (
              <div className="grid gap-1 bg-slate-100 sm:grid-cols-2">
                {item.images.map((f, i) => (
                  <a key={f} href={`/api/files/${f}`} target="_blank" className={i === 0 && item.images.length % 2 === 1 ? "sm:col-span-2" : ""}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/files/${f}`} alt={`${item.title} photo ${i + 1}`} className="max-h-96 w-full object-cover" />
                  </a>
                ))}
              </div>
            ) : (
              <div className={`grid h-48 place-items-center text-7xl ${isLost ? "bg-rose-50" : "bg-emerald-50"}`}>{cat.icon}</div>
            )}
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`badge text-white ${isLost ? "bg-rose-600" : "bg-emerald-600"}`}>{isLost ? "LOST" : "FOUND"}</span>
                <span className={`badge ${item.status === "open" ? "bg-sky-100 text-sky-700" : "bg-slate-900 text-white"}`}>
                  {item.status === "open" ? "Open" : "Resolved"}
                </span>
                <span className="badge bg-slate-100 text-slate-700">{cat.icon} {cat.name}</span>
              </div>
              <h1 className="text-2xl font-extrabold sm:text-3xl">{item.title}</h1>
              <p className="whitespace-pre-line text-slate-700">{item.description}</p>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-slate-500">{isLost ? "Date lost" : "Date found"}</dt><dd className="font-semibold">🗓 {formatDate(item.eventDate)}</dd></div>
                <div><dt className="text-slate-500">Location</dt><dd className="font-semibold">📍 {item.area}, {item.district}, {item.division}</dd></div>
                {item.specificLocation && <div className="sm:col-span-2"><dt className="text-slate-500">Specific location</dt><dd className="font-semibold">{item.specificLocation}</dd></div>}
                <div><dt className="text-slate-500">Posted by</dt><dd className="font-semibold">{item.ownerName}</dd></div>
                <div><dt className="text-slate-500">Posted</dt><dd className="font-semibold">{timeAgo(item.createdAt)}</dd></div>
              </dl>
              {item.lat != null && item.lng != null && <ItemMap lat={item.lat} lng={item.lng} />}
            </div>
          </div>

          {/* Smart matches */}
          <section>
            <h2 className="mb-1 text-xl font-bold">Possible matches</h2>
            <p className="mb-4 text-sm text-slate-500">
              Scored on category {WEIGHTS.category}%, name {WEIGHTS.name}%, location {WEIGHTS.location}%, date {WEIGHTS.date}% and description {WEIGHTS.description}%.
            </p>
            {matches.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {matches.map((m) => (
                  <div key={m.item.id} className="space-y-2">
                    <ItemCard item={m.item} score={m.score} />
                    <div className="card space-y-1 p-3">
                      {Object.entries(m.breakdown).map(([k, v]) => (
                        <div key={k} className="flex items-center gap-2 text-xs text-slate-600">
                          <span className="w-20">{LABELS[k]}</span>
                          <div className="h-1.5 flex-1 rounded-full bg-slate-100">
                            <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${Math.round(v * 100)}%` }} />
                          </div>
                          <span className="w-9 text-right">{Math.round(v * 100)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="card p-6 text-sm text-slate-500">No similar {isLost ? "found" : "lost"} posts yet. You&apos;ll be notified when one appears.</p>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          {isOwner ? (
            <div className="card space-y-4 p-5">
              <h2 className="font-bold">Manage your post</h2>
              {item.verificationQuestion && (
                <p className="rounded-xl bg-slate-50 p-3 text-sm"><span className="text-slate-500">Verification question:</span><br />{item.verificationQuestion}</p>
              )}
              <form action={setItemStatusAction} className="flex gap-2">
                <input type="hidden" name="itemId" value={item.id} />
                <input type="hidden" name="status" value={item.status === "open" ? "resolved" : "open"} />
                <button className="btn-outline flex-1" type="submit">{item.status === "open" ? "Mark as resolved" : "Re-open post"}</button>
              </form>
              <form action={deleteItemAction}>
                <input type="hidden" name="itemId" value={item.id} />
                <button className="btn-outline w-full !text-rose-600" type="submit">Delete post</button>
              </form>
            </div>
          ) : user ? (
            <div className="card space-y-4 p-5">
              {approvedOwn && owner ? (
                <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                  <p className="font-bold">✅ Request approved</p>
                  <p className="mt-1">Contact {item.ownerName} to arrange the handover:</p>
                  <p className="mt-2 font-semibold">{owner.email}</p>
                  {owner.phone && <p className="font-semibold">{owner.phone}</p>}
                </div>
              ) : null}
              {ownClaims.filter((c) => c.claim.status === "pending").length > 0 && (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">⏳ Your request is pending review by the owner.</p>
              )}
              {item.status === "open" && item.moderation === "active" ? (
                <>
                  <h2 className="font-bold">{isLost ? "Found this item?" : "Is this yours?"}</h2>
                  <ClaimForm itemId={item.id} type={item.type} question={item.verificationQuestion} />
                </>
              ) : (
                <p className="text-sm text-slate-500">This post is no longer accepting requests.</p>
              )}
              <Link href={`/messages/${item.userId}?item=${item.id}`} className="btn-outline w-full">💬 Message {item.ownerName}</Link>
            </div>
          ) : (
            <div className="card space-y-3 p-5">
              <h2 className="font-bold">{isLost ? "Found this item?" : "Is this yours?"}</h2>
              <p className="text-sm text-slate-600">Log in to {isLost ? "contact the owner" : "submit a claim"} or send a message.</p>
              <Link href={`/login?next=/items/${item.id}`} className="btn-primary w-full">Log in</Link>
              <Link href="/register" className="btn-outline w-full">Create account</Link>
            </div>
          )}

          {isOwner && (
            <div className="card space-y-4 p-5">
              <h2 className="font-bold">
                {isLost ? "Finder requests" : "Claim requests"} ({claimRows.length})
              </h2>
              {claimRows.length === 0 && <p className="text-sm text-slate-500">No requests yet.</p>}
              {claimRows.map(({ claim, name, email, phone }) => (
                <div key={claim.id} className="space-y-2 rounded-xl border border-slate-200 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <strong>{name}</strong>
                    <span className={`badge ${claim.status === "pending" ? "bg-amber-100 text-amber-800" : claim.status === "approved" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                      {claim.status}
                    </span>
                  </div>
                  {claim.verificationAnswer && (
                    <p><span className="text-slate-500">Answer:</span> <strong>{claim.verificationAnswer}</strong></p>
                  )}
                  <p className="text-slate-700">{claim.message}</p>
                  <p className="text-xs text-slate-400">{timeAgo(claim.createdAt)}</p>
                  {claim.status === "approved" && (
                    <p className="text-xs text-emerald-700">{email}{phone ? ` · ${phone}` : ""}</p>
                  )}
                  <div className="flex gap-2">
                    {claim.status === "pending" && (
                      <form action={decideClaimAction} className="flex flex-1 gap-2">
                        <input type="hidden" name="claimId" value={claim.id} />
                        <button name="decision" value="approve" className="btn-success btn-sm flex-1" type="submit">Approve</button>
                        <button name="decision" value="reject" className="btn-outline btn-sm flex-1" type="submit">Decline</button>
                      </form>
                    )}
                    <Link href={`/messages/${claim.claimantId}?item=${item.id}`} className="btn-outline btn-sm">💬</Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isOwner && user && (
            <div className="card p-5"><ReportForm itemId={item.id} /></div>
          )}
        </aside>
      </div>
    </div>
  );
}
