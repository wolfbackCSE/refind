import type { Metadata } from "next";
import { Listing } from "@/components/Listing";

export const metadata: Metadata = { title: "Lost items" };
export const dynamic = "force-dynamic";

export default async function LostPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Listing
      basePath="/lost"
      fixedType="lost"
      title="Lost items"
      subtitle="People looking for their belongings. Seen something? Let them know."
      params={await searchParams}
    />
  );
}
