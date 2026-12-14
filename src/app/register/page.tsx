import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "@/components/ActionForms";

export const metadata: Metadata = { title: "Create account" };
export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <div className="container-page max-w-lg py-12">
      <div className="card p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold">Create your ReFind account</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">Free, and takes less than a minute.</p>
        <RegisterForm />
        <p className="mt-5 text-center text-sm text-slate-600">
          Already registered? <Link href="/login" className="font-semibold text-brand-700">Log in</Link>
        </p>
      </div>
    </div>
  );
}
