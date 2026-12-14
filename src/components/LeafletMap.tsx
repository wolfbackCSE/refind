"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LMap, Marker } from "leaflet";

type Props = {
  lat: number | null;
  lng: number | null;
  center: [number, number];
  zoom?: number;
  /** When provided the map is interactive: clicking / dragging the pin reports coordinates. */
  onPick?: (lat: number, lng: number) => void;
  className?: string;
};

const PIN =
  '<div style="font-size:32px;line-height:32px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))">📍</div>';

/** Leaflet + OpenStreetMap tiles. Used for both picking and displaying locations. */
export default function LeafletMap({ lat, lng, center, zoom = 12, onPick, className = "h-72 w-full" }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;
  const initial = useRef({ lat, lng, center, zoom });

  // init once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !el.current) return;
      leaflet.current = L;
      const init = initial.current;
      const m = L.map(el.current, { scrollWheelZoom: !!pickRef.current }).setView(
        init.lat != null && init.lng != null ? [init.lat, init.lng] : init.center,
        init.lat != null ? 15 : init.zoom,
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(m);
      const icon = L.divIcon({ html: PIN, className: "refind-pin", iconSize: [32, 32], iconAnchor: [16, 30] });
      const place = (la: number, ln: number) => {
        if (marker.current) marker.current.setLatLng([la, ln]);
        else {
          const mk = L.marker([la, ln], { icon, draggable: !!pickRef.current }).addTo(m);
          mk.on("dragend", () => {
            const p = mk.getLatLng();
            pickRef.current?.(p.lat, p.lng);
          });
          marker.current = mk;
        }
      };
      if (init.lat != null && init.lng != null) place(init.lat, init.lng);
      m.on("click", (e) => {
        if (!pickRef.current) return;
        place(e.latlng.lat, e.latlng.lng);
        pickRef.current(e.latlng.lat, e.latlng.lng);
      });
      map.current = m;
      setTimeout(() => m.invalidateSize(), 100);
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
  }, []);

  // react to external coordinate changes (e.g. "use my location", clearing)
  useEffect(() => {
    const m = map.current;
    const L = leaflet.current;
    if (!m || !L) return;
    if (lat == null || lng == null) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (marker.current) marker.current.setLatLng([lat, lng]);
    else {
      const icon = L.divIcon({ html: PIN, className: "refind-pin", iconSize: [32, 32], iconAnchor: [16, 30] });
      const mk = L.marker([lat, lng], { icon, draggable: !!pickRef.current }).addTo(m);
      mk.on("dragend", () => {
        const p = mk.getLatLng();
        pickRef.current?.(p.lat, p.lng);
      });
      marker.current = mk;
    }
    m.setView([lat, lng], Math.max(m.getZoom(), 15));
  }, [lat, lng]);

  // recenter when division changes
  useEffect(() => {
    if (map.current && lat == null) map.current.setView(center, zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center[0], center[1]]);

  return <div ref={el} className={`${className} overflow-hidden rounded-xl border border-slate-300`} />;
}
