"use client";

import { useState } from "react";
import { areasOf, DIVISION_NAMES, districtsOf } from "@/lib/locations";

type Props = {
  division?: string;
  district?: string;
  area?: string;
  /** "post": area is a required free-text input with suggestions. "filter": division + district only. */
  mode: "post" | "filter";
  onDivisionChange?: (division: string) => void;
};

/** Cascading Division → District → Area dropdowns. */
export function LocationFields({ division = "", district = "", area = "", mode, onDivisionChange }: Props) {
  const [div, setDiv] = useState(division);
  const [dist, setDist] = useState(district);
  const required = mode === "post";

  return (
    <>
      <div>
        <label className="label" htmlFor="division">Division</label>
        <select
          id="division"
          name="division"
          className="input"
          required={required}
          value={div}
          onChange={(e) => {
            setDiv(e.target.value);
            setDist("");
            onDivisionChange?.(e.target.value);
          }}
        >
          <option value="">{required ? "Select division" : "All divisions"}</option>
          {DIVISION_NAMES.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="district">District</label>
        <select
          id="district"
          name="district"
          className="input"
          required={required}
          value={dist}
          disabled={!div}
          onChange={(e) => setDist(e.target.value)}
        >
          <option value="">{required ? "Select district" : "All districts"}</option>
          {districtsOf(div).map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </div>
      {mode === "post" && (
        <div>
          <label className="label" htmlFor="area">Area</label>
          <input
            id="area"
            name="area"
            className="input"
            required
            maxLength={80}
            defaultValue={area}
            list="area-options"
            placeholder={dist ? "Choose or type an area" : "Select a district first"}
            autoComplete="off"
          />
          <datalist id="area-options">
            {areasOf(dist).map((a) => (
              <option key={a} value={a} />
            ))}
          </datalist>
        </div>
      )}
    </>
  );
}
