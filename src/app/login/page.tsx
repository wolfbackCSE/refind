import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { ensureSeed } from "@/lib/seed";
import { LoginForm } from "@/components/ActionForms";

export const metadata: Metadata = { title: "Log in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await ensureSeed();
  if (await getCurrentUser()) redirect("/dashboard");
  const { next } = await searchParams;
  return (
    <div className="container-page max-w-md py-12">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold">Welcome back</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">Log in to post, claim and message.</p>
        <LoginForm next={next} />
        <p className="mt-5 text-center text-sm text-slate-600">
          New to ReFind? <Link href="/register" className="font-semibold text-brand-700">Create an account</Link>
        </p>
        <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
          Demo accounts — user: demo@refind.app / Demo@12345 · admin: admin@refind.app / Admin@12345
        </p>
      </div>
    </div>
  );
}
