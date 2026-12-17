"use client";

import { CaretRightIcon, CheckIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { gpsPlace } from "@/lib/places";
import type { Place } from "@/lib/types";

const ROW = "flex min-h-[56px] w-full items-center gap-3 py-2 text-left text-[17px] active:bg-raised";

/** „Stoenești, Olt” → „Stoenești” și „Olt” la dreapta (Figma 0b1); „București” rămâne un singur cuvânt. */
function split(place: Place): [string, string] {
  const tail = `, ${place.county}`;
  return place.county && place.name.endsWith(tail) ? [place.name.slice(0, -tail.length), place.county] : [place.name, ""];
}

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

  const end = (id: string) =>
    current?.id === id ? (
      <CheckIcon size={20} weight="bold" aria-hidden className="shrink-0 text-primary" />
    ) : (
      <CaretRightIcon size={16} weight="bold" aria-hidden className="shrink-0 text-fg-muted" />
    );
  return (
    <div>
      <ul className="divide-y divide-line">
        {places.map((place) => {
          const [name, county] = split(place);
          return (
            <li key={place.id}>
              <button type="button" className={ROW} onClick={() => onPick(place)} aria-current={current?.id === place.id ? "true" : undefined}>
                <span className="flex-1">{name}</span>
                {county ? <span className="text-fg-muted">{county}</span> : null}
                {end(place.id)}
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" className={ROW} onClick={locate} disabled={locating} aria-current={current?.id === "gps" ? "true" : undefined}>
            <span className="flex-1">{locating ? "Caut unde ești…" : "Unde sunt acum"}</span>
            {end("gps")}
          </button>
        </li>
      </ul>
      <p role="status" className="mt-2 font-medium">
        {error}
      </p>
    </div>
  );
}
