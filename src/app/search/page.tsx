import type { Metadata } from "next";
import { Listing } from "@/components/Listing";

export const metadata: Metadata = { title: "Search lost & found items" };
export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Listing
      basePath="/search"
      title="Search ReFind"
      subtitle="Filter by keyword, category, location and date."
      params={await searchParams}
    />
  );
}
