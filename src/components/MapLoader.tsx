"use client";

import dynamic from "next/dynamic";

/** Leaflet touches `window`, so it must be loaded client-side only. */
export const LeafletMapClient = dynamic(() => import("@/components/LeafletMap"), {
  ssr: false,
  loading: () => <div className="h-72 w-full animate-pulse rounded-xl bg-slate-200" />,
});

export function ItemMap({ lat, lng }: { lat: number; lng: number }) {
  return <LeafletMapClient lat={lat} lng={lng} center={[lat, lng]} zoom={15} className="h-64 w-full" />;
}
