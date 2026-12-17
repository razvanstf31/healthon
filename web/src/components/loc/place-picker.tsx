"use client";

import { CheckIcon, CrosshairIcon, MapPinIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { gpsPlace } from "@/lib/places";
import type { Place } from "@/lib/types";

const ROW = "flex min-h-touch w-full items-center gap-3 rounded-control px-3 py-2 text-left text-lg font-medium active:bg-raised";

/** „Unde locuiești?”: locurile demonstrației și GPS-ul, cerut doar la atingere (§5). */
export function PlacePicker({ places, current, onPick }: { places: Place[]; current?: Place; onPick: (place: Place) => void }) {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  function locate() {
    setError("");
    if (!("geolocation" in navigator)) return setError("Telefonul nu ne spune unde ești. Alege un loc din listă.");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const round = (x: number) => Math.round(x * 100) / 100; // ~1 km: destul pentru aer, nu arată casa
        onPick(gpsPlace([round(coords.longitude), round(coords.latitude)]));
      },
      () => {
        setLocating(false);
        setError("Nu am putut afla unde ești. Permite locația sau alege un loc din listă.");
      },
      { timeout: 15000, maximumAge: 600000 },
    );
  }

  const check = (id: string) => (current?.id === id ? <CheckIcon size={22} weight="bold" aria-hidden className="shrink-0 text-primary" /> : null);
  return (
    <div>
      <ul>
        {places.map((place) => (
          <li key={place.id}>
            <button type="button" className={ROW} onClick={() => onPick(place)} aria-current={current?.id === place.id ? "true" : undefined}>
              <MapPinIcon size={24} aria-hidden className="shrink-0 text-primary" />
              <span className="flex-1">{place.name}</span>
              {check(place.id)}
            </button>
          </li>
        ))}
        <li>
          <button type="button" className={ROW} onClick={locate} disabled={locating} aria-current={current?.id === "gps" ? "true" : undefined}>
            <CrosshairIcon size={24} aria-hidden className="shrink-0 text-primary" />
            <span className="flex-1">{locating ? "Caut unde ești…" : "Unde sunt acum"}</span>
            {check("gps")}
          </button>
        </li>
      </ul>
      <p role="status" className="mt-2 font-medium">
        {error}
      </p>
    </div>
  );
}
