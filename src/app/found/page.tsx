import type { Metadata } from "next";
import { Listing } from "@/components/Listing";

export const metadata: Metadata = { title: "Found items" };
export const dynamic = "force-dynamic";

export default async function FoundPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Listing
      basePath="/found"
      fixedType="found"
      title="Found items"
      subtitle="Items waiting for their owners. Recognise something? Submit a claim."
      params={await searchParams}
    />
  );
}
