/**
 * Fundalul hărții: OpenStreetMap prin stilul Liberty de la OpenFreeMap, încărcat ca în Teralis (lib/map-config.ts ›
 * loadBasemapStyle), apoi liniștit după ideea din Teralis lib/basemap-neutral.ts: aproape monocrom, gri-albastru rece,
 * ca singurele culori tari de pe ecran să fie formele nivelurilor și accentul albastru. Regulile merg după source-layer
 * și tipul stratului, nu după o listă de id-uri, ca un Liberty nou să fie tot calm. Pur, pentru node --test.
 */

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
/** Dalele OpenFreeMap se opresc la z14: peste, serverul dă fișiere goale și harta se albește. */
export const BASEMAP_TILE_MAX_ZOOM = 14;

type Layer = {
  id: string;
  type: string;
  minzoom?: number;
  maxzoom?: number;
  filter?: unknown;
  "source-layer"?: string;
  layout?: Record<string, unknown>;
  paint?: Record<string, unknown>;
};

export type BasemapStyle = { sources?: Record<string, { type?: string; maxzoom?: number }>; layers?: Layer[] };

const C = {
  land: "#eef2f6",
  settlement: "#e7ecf1",
  green: "#e3ece9",
  water: "#cfe0ef",
  waterLine: "#bcd3e8",
  building: "#dde4eb",
  buildingLine: "#d3dbe3",
  road: "#ffffff",
  casing: "#dce3ea",
  rail: "#d6dde5",
  border: "#b4c0cd",
  placeLabel: "#3a4f66",
  waterLabel: "#5a7a99",
  halo: "#ffffff",
};

/** Straturi care nu ajută un om să-și găsească satul: magazine, numere de casă, aeroporturi, relief, curbe de nivel. */
const NOISE_SOURCES = new Set(["poi", "housenumber", "aeroway", "aerodrome_label", "mountain_peak", "contour", "hillshade"]);
const MAIN_ROADS = ["match", ["get", "class"], ["motorway", "trunk", "primary"], true, false];
const ROMANIAN_NAME = ["coalesce", ["get", "name:ro"], ["get", "name"], ["get", "name_en"]];

function isNoise(layer: Layer): boolean {
  const { id, type } = layer;
  const source = layer["source-layer"];
  if (type === "raster" || type === "hillshade" || type === "fill-extrusion") return true;
  if ((source && NOISE_SOURCES.has(source)) || (layer.paint && "fill-pattern" in layer.paint)) return true;
  // Săgeți de sens unic, hașura căii ferate, poteci.
  if (/arrow|hatching|path|pedestrian/.test(id)) return true;
  if (type !== "symbol") return false;
  // Etichete: doar localități și ape mari. Fără nume de străzi, de râuri, de țări sau de regiuni.
  if (source === "transportation_name") return !/shield/.test(id);
  if (source === "waterway") return true;
  return source === "place" && /country|state|continent/.test(id);
}

function fillColor(layer: Layer): string {
  const source = layer["source-layer"];
  if (source === "water") return C.water;
  if (source === "building") return C.building;
  if (source === "park" || /wood|grass/.test(layer.id)) return C.green;
  return /residential/.test(layer.id) ? C.settlement : C.land;
}

export function calmBasemap(style: BasemapStyle): BasemapStyle {
  const vector = style.sources?.openmaptiles;
  // Peste z14 harta mărește dalele reale în loc să ceară dale goale.
  if (vector?.type === "vector") vector.maxzoom = BASEMAP_TILE_MAX_ZOOM;
  for (const layer of style.layers ?? []) {
    if (isNoise(layer)) {
      layer.layout = { ...layer.layout, visibility: "none" };
      continue;
    }
    const { id, type } = layer;
    const source = layer["source-layer"];
    const paint = (layer.paint ??= {});
    if (type === "background") paint["background-color"] = C.land;
    else if (type === "fill") {
      paint["fill-color"] = fillColor(layer);
      if ("fill-outline-color" in paint) paint["fill-outline-color"] = source === "building" ? C.buildingLine : fillColor(layer);
      // Clădirile doar de aproape, unde ajută la orientare.
      if (source === "building") {
        layer.minzoom = 15;
        delete layer.maxzoom;
      }
    } else if (type === "line") {
      if (source === "waterway") paint["line-color"] = C.waterLine;
      else if (source === "park") paint["line-color"] = C.green;
      else if (source === "boundary") {
        paint["line-color"] = C.border;
        paint["line-width"] = 1;
      } else if (source === "transportation") paint["line-color"] = /rail/.test(id) ? C.rail : /casing/.test(id) ? C.casing : C.road;
    } else if (type === "symbol") {
      if (/shield/.test(id)) {
        // Scuturi doar pe autostrăzi și drumuri naționale mari.
        layer.filter = layer.filter ? ["all", layer.filter, MAIN_ROADS] : MAIN_ROADS;
        continue;
      }
      layer.layout = { ...layer.layout, "text-field": ROMANIAN_NAME };
      paint["text-color"] = source === "water_name" ? C.waterLabel : C.placeLabel;
      paint["text-halo-color"] = C.halo;
      // Mai puține nume: cătunele și cartierele de aproape, satele de la nivel de județ în jos.
      if (id === "label_other") layer.minzoom = Math.max(layer.minzoom ?? 0, 13);
      if (id === "label_village") layer.minzoom = Math.max(layer.minzoom ?? 0, 10);
    }
  }
  return style;
}

export async function loadBasemapStyle(): Promise<BasemapStyle> {
  const res = await fetch(STYLE_URL);
  if (!res.ok) throw new Error(`Basemap style failed (${res.status})`);
  return calmBasemap(await res.json());
}
