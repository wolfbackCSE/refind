import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ItemForm } from "@/components/ItemForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Post an item" };

export default async function PostPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (type !== "lost" && type !== "found") notFound();
  await requireUser();
  const isLost = type === "lost";

  return (
    <div className="container-page max-w-3xl py-8 sm:py-10">
      <div className="mb-6 inline-flex rounded-xl bg-slate-200 p-1 text-sm font-semibold">
        <Link href="/post/lost" className={`rounded-lg px-4 py-2 ${isLost ? "bg-white text-rose-600 shadow" : "text-slate-600"}`}>I lost something</Link>
        <Link href="/post/found" className={`rounded-lg px-4 py-2 ${!isLost ? "bg-white text-emerald-600 shadow" : "text-slate-600"}`}>I found something</Link>
      </div>
      <h1 className="text-2xl font-extrabold sm:text-3xl">{isLost ? "Report a lost item" : "Post a found item"}</h1>
      <p className="mb-6 mt-1 text-slate-600">
        {isLost
          ? "The more detail you give, the better ReFind can match it with found items."
          : "Thank you for helping! Add a private verification question so only the real owner can claim it."}
      </p>
      <ItemForm type={type} />
    </div>
  );
}
