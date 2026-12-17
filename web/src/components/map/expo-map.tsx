"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { CircleNotch, Minus, NavigationArrow, Plus, X } from "@phosphor-icons/react";
import type { GeoJSONSource, Map as MapLibreMap, MapOptions, Marker } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { LevelShape } from "@/components/ui/level";
import { LEVELS } from "@/lib/levels";
import { loadBasemapStyle } from "@/lib/map/basemap";
import {
  airPoints,
  gapPoints,
  industryPoints,
  toCollection,
  waterPoints,
  type GapFile,
  type IndustryFile,
  type MapPoint,
  type SensorRecord,
  type WaterFile,
} from "@/lib/map/points";
import type { Level } from "@/lib/types";

export type MapLayerId = "apa" | "aer" | "industrie";

export type ExpoMapProps = {
  /** [lng, lat] */
  center: [number, number];
  zoom: number;
  /** Stratul activ la deschidere. Unul singur activ o dată (docs/INTERFATA.md §2). */
  initialLayer?: MapLayerId;
  /**
   * "hero": sus pe ecranul principal, lipită de margini; pagina pune pastila locului în colțul de sus-stânga.
   * "embedded": cu comenzi, straturi și legendă. "plain": doar fundalul și acul, fără atingere (prima deschidere, foaia „De ce?”).
   */
  variant?: "hero" | "embedded" | "plain";
  /** Acul locului. În "plain" apare abia după zbor (Figma › Mișcare). */
  pin?: boolean;
  /** Stratul „Industrie” apare doar când există public/data/industrie.geojson (îl verifică pagina, pe server). */
  industry?: boolean;
  /** "hero" micșorată de om: doar fundalul, acul și creditele; straturile, locația și notele se ascund. */
  compact?: boolean;
  className?: string;
};

type PointInfo = Omit<MapPoint, "lng" | "lat">;

/** Un fișier din public/data care lipsește înseamnă „nu avem încă date”, nu eroare. */
async function getJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}

/** Sursa și licența stau în cardul fiecărui punct; creditele hărții rămân pe un rând. */
const LAYERS: { id: MapLayerId; label: string; load: () => Promise<MapPoint[]> }[] = [
  {
    id: "apa",
    label: "Apă",
    // Datele echipei (demo/, copiate de prebuild): stațiile și localitățile fără stație cu date în apropiere.
    load: async () => {
      const [stations, gaps] = await Promise.all([getJson<WaterFile>("/data/statii.geojson"), getJson<GapFile>("/data/goluri.geojson")]);
      return [...(stations ? waterPoints(stations) : []), ...(gaps ? gapPoints(gaps) : [])];
    },
  },
  {
    id: "aer",
    label: "Aer",
    // ~20 kB comprimat, CORS deschis. Doar ultimele ~5 minute: de aceea ghidul OMS pe o zi, nu cel pe un an.
    load: async () => airPoints((await getJson<SensorRecord[]>("https://data.sensor.community/airrohr/v1/filter/country=RO")) ?? []),
  },
  {
    id: "industrie",
    label: "Industrie",
    load: async () => {
      const file = await getJson<IndustryFile>("/data/industrie.geojson");
      return file ? industryPoints(file) : [];
    },
  },
];

/** The three map layers of one data layer: groups (circle + count) far away, level shapes close up. */
const mapLayers = (id: MapLayerId) => [`expo-${id}-grup`, `expo-${id}-numar`, `expo-${id}`];

const ORDER: Level[] = ["ridicat", "moderat", "scazut", "necunoscut"];
const TOKEN: Record<Level, string> = { ridicat: "danger", moderat: "warn", scazut: "ok", necunoscut: "unknown" };
const UNKNOWN_NOTE = "Necunoscut nu înseamnă fără risc.";

/** A colour token from globals.css, with commas so canvas, SVG and MapLibre all read it. */
const token = (name: string) =>
  `rgb(${getComputedStyle(document.documentElement).getPropertyValue(`--c-${name}`).trim().split(/\s+/).join(",")})`;

/** Forma nivelului (ca în components/ui/level.tsx), 14 px cu contur alb de 2 px, ca să se citească pe orice fundal. */
function levelImage(level: Level): ImageData {
  const px = 2; // pixelRatio
  const s = 18 * px;
  const m = 2 * px;
  const ctx = Object.assign(document.createElement("canvas"), { width: s, height: s }).getContext("2d")!;
  const color = token(TOKEN[level]);
  const shape = () => {
    ctx.beginPath();
    if (level === "ridicat") {
      ctx.moveTo(s / 2, m);
      ctx.lineTo(s - m, s - m);
      ctx.lineTo(m, s - m);
    } else if (level === "moderat") {
      ctx.moveTo(s / 2, m);
      ctx.lineTo(s - m, s / 2);
      ctx.lineTo(s / 2, s - m);
      ctx.lineTo(m, s / 2);
    } else if (level === "scazut") ctx.arc(s / 2, s / 2, s / 2 - m, 0, Math.PI * 2);
    else ctx.rect(m, m, s - 2 * m, s - 2 * m);
    ctx.closePath();
  };
  shape();
  ctx.lineJoin = "round";
  ctx.lineWidth = 2 * m; // half of it shows outside the fill: the 2 px white outline
  ctx.strokeStyle = "#fff";
  ctx.stroke();
  ctx.fillStyle = level === "necunoscut" ? "#fff" : color;
  ctx.fill();
  if (level === "necunoscut") {
    // Gri hașurat, niciodată verde (§2).
    ctx.save();
    ctx.clip();
    ctx.beginPath();
    for (let x = -s; x < s; x += 3 * px) {
      ctx.moveTo(x, s);
      ctx.lineTo(x + s, 0);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = px;
    ctx.stroke();
    ctx.restore();
    shape();
    ctx.strokeStyle = color;
    ctx.lineWidth = px;
    ctx.stroke();
  }
  return ctx.getImageData(0, 0, s, s);
}

// Focus outline drawn inside: the rounded panel clips anything outside its buttons.
const PANEL_BUTTON =
  "grid h-touch w-touch place-items-center text-fg focus-visible:outline-offset-[-3px] active:bg-fg/5 disabled:opacity-40";

export default function ExpoMap({ center, zoom, initialLayer = "apa", variant = "embedded", pin = true, industry = false, compact = false, className }: ExpoMapProps) {
  const hero = variant === "hero";
  const plain = variant === "plain";
  const layers = industry ? LAYERS : LAYERS.filter((layer) => layer.id !== "industrie");
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const placeMarker = useRef<Marker | null>(null);
  const userMarker = useRef<Marker | null>(null);
  const requested = useRef(new Set<MapLayerId>());
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState<MapLayerId>(initialLayer);
  const [data, setData] = useState<Partial<Record<MapLayerId, MapPoint[] | "eroare">>>({});
  const [inView, setInView] = useState(true);
  const [point, setPoint] = useState<PointInfo | null>(null);
  const [locating, setLocating] = useState(false);
  const [gpsNote, setGpsNote] = useState<string | null>(null);
  const [lng, lat] = center;

  // Built once, with the first center and zoom; later changes go through the next effect.
  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | undefined;
    Promise.all([import("maplibre-gl"), loadBasemapStyle()])
      .then(([maplibre, style]) => {
        if (cancelled || !container.current) return;
        // Next bundles MapLibre, so its default worker URL 404s and the map stays blank (scripts/copy-maplibre.mjs).
        maplibre.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
        const m = new maplibre.Map({
          container: container.current,
          style: style as MapOptions["style"],
          center,
          zoom,
          maxZoom: 18,
          interactive: !plain,
          // Compact credits: open on arrival (as the OpenStreetMap licence asks), folded to an (i) after the first drag.
          // "plain" can't be tapped, so the folding control would stay open over the page: it draws its own short credit.
          attributionControl: plain ? false : { compact: true },
          // On the home screen one finger scrolls the page, two move the map.
          cooperativeGestures: hero,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          locale: {
            "Map.Title": "Hartă",
            "Marker.Title": "Locul ales",
            "AttributionControl.ToggleAttribution": "Sursele hărții",
            "CooperativeGesturesHandler.MobileHelpText": "Mișcă harta cu două degete",
            "CooperativeGesturesHandler.WindowsHelpText": "Ține apăsat Ctrl ca să mărești harta",
            "CooperativeGesturesHandler.MacHelpText": "Ține apăsat ⌘ ca să mărești harta",
          },
        });
        map = m;
        m.touchZoomRotate.disableRotation();
        // Liberty names icons its sprite lacks: a transparent pixel stands in, so MapLibre stops warning on every tile.
        m.setMissingStyleImageResolver((id) => {
          if (!m.hasImage(id)) m.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) });
        });
        placeMarker.current = new maplibre.Marker({ color: token("primary") }).setLngLat(center).addTo(m);
        // The page resizes the map (smaller hero, full screen): follow the box, keeping the centre.
        const observer = new ResizeObserver(() => m.resize());
        observer.observe(container.current);
        m.once("remove", () => observer.disconnect());
        // The credits open on arrival (OSM asks for them to be seen) and fold to the (i) after 5 s, as after a drag.
        const fold = setTimeout(() => m.getContainer().querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show"), 5000);
        m.once("remove", () => clearTimeout(fold));
        if (plain) {
          placeMarker.current.getElement().style.visibility = "hidden";
          // No data layers here: the style is enough to fly, no need to wait for every tile ("load").
          m.once("style.load", () => {
            mapRef.current = m;
            setReady(true);
          });
          return;
        }
        m.on("load", () => {
          for (const level of ORDER) m.addImage(`nivel-${level}`, levelImage(level), { pixelRatio: 2 });
          const grouped = ["has", "point_count"] as ["has", string];
          for (const { id } of LAYERS) {
            const source = `expo-${id}`;
            const [group, count, shapes] = mapLayers(id);
            // Up to county zoom, nearby points merge into one calm circle with a count; the shapes appear closer in.
            m.addSource(source, { type: "geojson", data: toCollection([]), cluster: true, clusterMaxZoom: 8, clusterRadius: 40 });
            m.addLayer({
              id: group,
              type: "circle",
              source,
              filter: grouped,
              layout: { visibility: "none" },
              paint: {
                "circle-color": "#fff",
                "circle-radius": ["step", ["get", "point_count"], 14, 20, 17, 100, 21],
                "circle-stroke-color": token("line-strong"),
                "circle-stroke-width": 1,
              },
            });
            m.addLayer({
              id: count,
              type: "symbol",
              source,
              filter: grouped,
              layout: {
                visibility: "none",
                "text-field": ["get", "point_count_abbreviated"],
                "text-font": ["Noto Sans Bold"],
                "text-size": 14,
                "text-allow-overlap": true,
              },
              paint: { "text-color": token("fg") },
            });
            m.addLayer({
              id: shapes,
              type: "symbol",
              source,
              filter: ["!", grouped],
              layout: {
                visibility: "none",
                "icon-image": ["concat", "nivel-", ["get", "level"]],
                // The most severe point wins a collision, so a „ridicat” is never hidden under a „scăzut”.
                "symbol-sort-key": ["get", "rank"],
                // Village names stay readable under the points.
                "icon-ignore-placement": true,
              },
            });
          }
          mapRef.current = m;
          setReady(true);
        });
        // A finger is wider than a 14 px shape: look in a 48 px square around the tap.
        m.on("click", ({ point: { x, y } }) => {
          const [hit] = m.queryRenderedFeatures(
            [
              [x - 24, y - 24],
              [x + 24, y + 24],
            ],
            { layers: LAYERS.flatMap(({ id }) => mapLayers(id)) },
          );
          const props = hit?.properties;
          if (hit && props?.cluster_id != null && hit.geometry.type === "Point") {
            const at = hit.geometry.coordinates as [number, number];
            void (m.getSource(hit.layer.source) as GeoJSONSource)
              .getClusterExpansionZoom(props.cluster_id)
              .then((z) => m.easeTo({ center: at, zoom: z }));
            setPoint(null);
            return;
          }
          setPoint(hit ? (props as PointInfo) : null);
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      placeMarker.current = null;
      userMarker.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    // MapLibre turns flyTo into an instant jump under prefers-reduced-motion (maplibre-gl › Map.flyTo).
    map.flyTo({ center: [lng, lat], zoom, duration: 900 });
    const marker = placeMarker.current;
    marker?.setLngLat([lng, lat]);
    if (!plain || !marker) return;
    // "plain": the pin lands once the flight is over; a jump (reduced motion, same place) ends before `once` would hear it.
    const show = () => (marker.getElement().style.visibility = pin ? "visible" : "hidden");
    marker.getElement().style.visibility = "hidden";
    if (!map.isMoving()) return void show();
    map.once("moveend", show);
    return () => void map.off("moveend", show);
  }, [ready, lng, lat, zoom, plain, pin]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !hero) return;
    // In the small strip the place pill covers the left and the size button the middle: the place moves to the right.
    map.easeTo({ center: [lng, lat], padding: compact ? { left: 180, top: 0, right: 0, bottom: 40 } : { left: 0, top: 0, right: 0, bottom: 0 }, duration: 240 });
  }, [ready, hero, compact, lng, lat]);

  useEffect(() => {
    if (plain || requested.current.has(active)) return;
    requested.current.add(active);
    const id = active;
    LAYERS.find((layer) => layer.id === id)!
      .load()
      .then(
        (points) => setData((d) => ({ ...d, [id]: points })),
        () => {
          requested.current.delete(id); // tried again the next time the layer is chosen
          setData((d) => ({ ...d, [id]: "eroare" }));
        },
      );
  }, [active]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || plain) return;
    for (const { id } of LAYERS) {
      for (const layer of mapLayers(id)) map.setLayoutProperty(layer, "visibility", id === active ? "visible" : "none");
      const points = data[id];
      if (Array.isArray(points)) void (map.getSource(`expo-${id}`) as GeoJSONSource).setData(toCollection(points));
    }
    const points = data[active];
    if (!Array.isArray(points)) return;
    // „Nu avem date aici” is about what is on screen, not about the whole country.
    const check = () => {
      const bounds = map.getBounds();
      setInView(points.some((p) => bounds.contains([p.lng, p.lat])));
    };
    check();
    map.on("moveend", check);
    map.on("resize", check);
    return () => {
      map.off("moveend", check);
      map.off("resize", check);
    };
  }, [ready, active, data]);

  function locate() {
    const map = mapRef.current;
    if (!map) return;
    // Geolocation needs https; a phone on http://<LAN IP> has none.
    if (!window.isSecureContext || !navigator.geolocation) {
      setGpsNote("Locația nu merge pe această pagină. Caută locul după nume.");
      return;
    }
    setLocating(true);
    setGpsNote(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        if (mapRef.current !== map) return;
        const at: [number, number] = [coords.longitude, coords.latitude];
        if (userMarker.current) userMarker.current.setLngLat(at);
        else {
          const dot = document.createElement("div");
          dot.className = "h-5 w-5 rounded-full border-[3px] border-white bg-primary shadow-float";
          dot.setAttribute("role", "img");
          dot.setAttribute("aria-label", "Ești aici");
          void import("maplibre-gl").then(({ Marker }) => {
            if (mapRef.current === map && !userMarker.current) userMarker.current = new Marker({ element: dot }).setLngLat(at).addTo(map);
          });
        }
        map.flyTo({ center: at, zoom: Math.max(map.getZoom(), 13) });
      },
      (error) => {
        setLocating(false);
        setGpsNote(
          error.code === error.PERMISSION_DENIED
            ? "Nu avem voie să vedem locația. O poți permite din setările browserului."
            : "Nu am aflat unde ești. Încearcă din nou.",
        );
      },
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 60_000 },
    );
  }

  const points = data[active];
  // Short on purpose: in the 300 px hero a taller card would reach the place pill at the top-left.
  const empty =
    points === "eroare"
      ? "Nu am putut încărca datele."
      : points && (!points.length || !inView)
        ? `Nu avem încă date ${points.length ? "aici" : "pentru stratul acesta"}.`
        : null;
  const note = gpsNote ?? empty;

  const locateButton = (
    <button
      type="button"
      aria-label="Unde sunt (locația rămâne pe telefon)"
      className={`${PANEL_BUTTON} !text-primary`}
      disabled={!ready || locating}
      onClick={locate}
    >
      {locating ? <CircleNotch size={22} className="animate-spin motion-reduce:animate-none" /> : <NavigationArrow size={22} className="rotate-90" />}
    </button>
  );

  const loadingNote = ready ? null : (
    <p className="absolute inset-0 grid place-items-center px-6 text-center text-fg-muted">
      {failed ? "Harta nu se poate încărca acum. Verifică internetul." : "Harta se încarcă…"}
    </p>
  );

  if (plain) {
    return (
      <div className={`relative isolate overflow-hidden bg-raised ${className ?? "h-48"}`}>
        <div ref={container} className="h-full w-full" />
        {loadingNote}
        {/* The parent moves it with [&_.expo-credit]:… when something covers the bottom edge. */}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
          className="expo-credit absolute bottom-1.5 right-2 z-10 rounded-[6px] bg-panel/75 px-1.5 text-xs text-fg-muted"
        >
          © OpenMapTiles © OpenStreetMap
        </a>
      </div>
    );
  }

  return (
    <div
      className={`relative isolate overflow-hidden bg-raised ${
        // The page's verdict card covers the bottom 40 px of the hero: the map credits go up, above it.
        hero ? "[&_.maplibregl-ctrl-bottom-right]:bottom-10" : ""
      } ${className ?? (hero ? "h-[300px]" : "h-80")}`}
    >
      {/* Not `absolute inset-0`: maplibre-gl.css sets this element to position: relative, and it would collapse to 0 px. */}
      <div ref={container} className="h-full w-full" />
      {loadingNote}

      {/* Sus-dreapta: sus-stânga e a pastilei locului în „hero”. Acolo, ciupitul ține loc de +/−. */}
      {compact ? null : hero ? (
        <div className="glass absolute right-3 top-3 z-10 overflow-hidden rounded-control">{locateButton}</div>
      ) : (
        <div className="glass absolute right-3 top-3 z-10 flex flex-col divide-y divide-fg/10 overflow-hidden rounded-control">
          <button type="button" aria-label="Apropie harta" className={PANEL_BUTTON} disabled={!ready} onClick={() => mapRef.current?.zoomIn()}>
            <Plus size={22} />
          </button>
          <button type="button" aria-label="Depărtează harta" className={PANEL_BUTTON} disabled={!ready} onClick={() => mapRef.current?.zoomOut()}>
            <Minus size={22} />
          </button>
          {locateButton}
        </div>
      )}

      {/* Hero: deasupra creditelor ridicate. Embedded: sus-stânga, lângă panoul de zoom. */}
      <div
        role="group"
        aria-label="Ce arată harta"
        className={`glass absolute left-3 z-10 rounded-full p-1 ${compact ? "hidden" : "flex"} ${hero ? "bottom-[78px]" : "top-3"}`}
      >
        {layers.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === active}
            onClick={() => {
              setActive(id);
              setPoint(null);
            }}
            className={`min-h-touch rounded-full px-4 ${
              id === active ? "bg-panel font-semibold text-primary shadow-card" : "font-medium text-fg active:bg-fg/5"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {compact ? null : note ? (
        <div
          role="status"
          className={`absolute left-3 z-10 flex items-start gap-2.5 rounded-card bg-panel shadow-float ${
            hero ? "bottom-[142px] right-3 px-4 py-3" : "bottom-[58px] max-w-[calc(100%-5.25rem)] p-4"
          }`}
        >
          {gpsNote ? null : (
            <span className="mt-1">
              <LevelShape level="necunoscut" size={16} />
            </span>
          )}
          <p className="flex-1">
            {note}
            {gpsNote ? null : (
              <>
                <br />
                {UNKNOWN_NOTE}
              </>
            )}
          </p>
          {gpsNote ? (
            <button
              type="button"
              aria-label="Închide mesajul"
              className="-m-2 grid h-touch w-touch shrink-0 place-items-center rounded-full active:bg-raised"
              onClick={() => setGpsNote(null)}
            >
              <X size={20} />
            </button>
          ) : null}
        </div>
      ) : hero ? null : (
        // One row, never wrapped; only in the sheet (on the home screen the verdict card says the level in words).
        <p className="glass absolute bottom-[58px] left-3 z-10 flex items-center gap-2.5 whitespace-nowrap rounded-[12px] px-3 py-1.5 text-sm">
          {points === undefined ? (
            "Se încarcă datele…"
          ) : (
            <>
              <span className="sr-only">Semnele de pe hartă: </span>
              {ORDER.map((level) => (
                <span key={level} className="inline-flex items-center gap-1">
                  <LevelShape level={level} size={12} />
                  {level === "necunoscut" ? "nu știm" : LEVELS[level].word}
                </span>
              ))}
            </>
          )}
        </p>
      )}

      {point && !compact ? (
        <section
          aria-label={point.title}
          className={`absolute inset-x-3 z-20 overflow-y-auto rounded-card bg-panel px-4 tabular-nums leading-snug shadow-float ${
            // Hero: between the place pill (top 68 px) and the page's verdict card (bottom 40 px).
            hero ? "bottom-10 max-h-[calc(100%-6.75rem)] py-3" : "bottom-3 max-h-[calc(100%-1.5rem)] py-4"
          }`}
        >
          <button
            type="button"
            aria-label="Închide"
            className="absolute right-1 top-1 grid h-touch w-touch place-items-center rounded-full active:bg-raised"
            onClick={() => setPoint(null)}
          >
            <X size={22} />
          </button>
          <h3 className="pr-10 font-semibold">{point.title}</h3>
          <p className="mt-1 flex items-start gap-2">
            <span className="mt-1">
              <LevelShape level={point.level} size={16} />
            </span>
            <span>
              <span className={`font-semibold ${LEVELS[point.level].text}`}>
                {point.level === "necunoscut" ? "Nu știm încă." : `${LEVELS[point.level].word[0].toUpperCase()}${LEVELS[point.level].word.slice(1)}:`}
              </span>{" "}
              {point.value}
            </span>
          </p>
          <p className="mt-2 text-fg-muted">{point.about}</p>
        </section>
      ) : null}
    </div>
  );
}
