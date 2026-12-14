"use client";

import { useActionState, useState } from "react";
import { createItemAction } from "@/actions/items";
import { CATEGORIES, MAX_IMAGES, MAX_IMAGE_BYTES } from "@/lib/constants";
import { DEFAULT_CENTER, DIVISIONS } from "@/lib/locations";
import { FormMessage, SubmitButton } from "@/components/SubmitButton";
import { LocationFields } from "@/components/LocationFields";
import { LeafletMapClient } from "@/components/MapLoader";

export function ItemForm({ type }: { type: "lost" | "found" }) {
  const [state, action] = useActionState(createItemAction, undefined);
  const [center, setCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [fileError, setFileError] = useState("");
  const isLost = type === "lost";
  const today = new Date().toISOString().slice(0, 10);

  function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setFileError("");
    if (files.length > MAX_IMAGES) {
      setFileError(`Please choose at most ${MAX_IMAGES} images.`);
    } else if (files.some((f) => f.size > MAX_IMAGE_BYTES)) {
      setFileError("Each image must be 5 MB or smaller.");
    } else if (files.some((f) => !["image/jpeg", "image/png", "image/webp"].includes(f.type))) {
      setFileError("Only JPG, PNG and WEBP images are allowed.");
    }
    setPreviews(files.map((f) => URL.createObjectURL(f)));
  }

  function locate() {
    navigator.geolocation?.getCurrentPosition(
      (p) => setPin({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setFileError("Could not read your location. Click the map instead."),
    );
  }

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="lat" value={pin?.lat ?? ""} />
      <input type="hidden" name="lng" value={pin?.lng ?? ""} />

      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-bold">1. Item details</h2>
        <div>
          <label className="label" htmlFor="title">Item name</label>
          <input id="title" name="title" className="input" required minLength={3} maxLength={120} placeholder={isLost ? "e.g. Black leather wallet" : "e.g. Set of keys with red keychain"} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="category">Category</label>
            <select id="category" name="category" className="input" required defaultValue="">
              <option value="" disabled>Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.icon} {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="eventDate">{isLost ? "Date lost" : "Date found"}</label>
            <input id="eventDate" name="eventDate" type="date" className="input" required max={today} defaultValue={today} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" className="input min-h-28" required minLength={10} maxLength={2000} placeholder="Colour, brand, size, distinguishing marks, contents…" />
          {!isLost && (
            <p className="mt-1 text-xs text-slate-500">Don&apos;t reveal every detail — keep one back to verify the real owner.</p>
          )}
        </div>
        {!isLost && (
          <div>
            <label className="label" htmlFor="verificationQuestion">Ownership verification question</label>
            <input id="verificationQuestion" name="verificationQuestion" className="input" required minLength={5} maxLength={200} placeholder="e.g. What name is printed on the ID card inside?" />
            <p className="mt-1 text-xs text-slate-500">Claimants must answer this. Only you will see their answers.</p>
          </div>
        )}
      </section>

      <section className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-bold">2. Location</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <LocationFields mode="post" onDivisionChange={(d) => setCenter(DIVISIONS[d]?.center ?? DEFAULT_CENTER)} />
        </div>
        <div>
          <label className="label" htmlFor="specificLocation">Specific location <span className="font-normal text-slate-400">(optional)</span></label>
          <input id="specificLocation" name="specificLocation" className="input" maxLength={160} placeholder="e.g. Near Road 8A bus stop, inside the CNG" />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="label !mb-0">Pin on map <span className="font-normal text-slate-400">(optional, improves matching)</span></span>
            <div className="flex gap-2">
              <button type="button" className="btn-outline btn-sm" onClick={locate}>📡 Use my location</button>
              {pin && <button type="button" className="btn-outline btn-sm" onClick={() => setPin(null)}>Clear</button>}
            </div>
          </div>
          <LeafletMapClient lat={pin?.lat ?? null} lng={pin?.lng ?? null} center={center} onPick={(lat, lng) => setPin({ lat, lng })} />
          <p className="mt-1 text-xs text-slate-500">
            {pin ? `Pinned: ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}` : "Click the map to drop a pin. Drag the pin to adjust."}
          </p>
        </div>
      </section>

      <section className="card space-y-3 p-5 sm:p-6">
        <h2 className="text-lg font-bold">3. Photos</h2>
        <input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={onFiles} className="input file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-brand-700" />
        <p className="text-xs text-slate-500">Up to {MAX_IMAGES} images (JPG, PNG, WEBP), 5 MB each.</p>
        {fileError && <p className="text-sm text-rose-600">{fileError}</p>}
        {previews.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {previews.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="Preview" className="aspect-square w-full rounded-lg object-cover" />
            ))}
          </div>
        )}
      </section>

      <FormMessage state={state} />
      <SubmitButton pending="Publishing…" className={isLost ? "btn-danger w-full sm:w-auto" : "btn-success w-full sm:w-auto"}>
        {isLost ? "Publish lost item" : "Publish found item"}
      </SubmitButton>
    </form>
  );
}
