import assert from "node:assert/strict";
import { test } from "node:test";
import { BASEMAP_TILE_MAX_ZOOM, calmBasemap } from "./basemap.ts";

test("fundal calm: doar localități și ape, nume românești, fără zgomot", () => {
  const style = calmBasemap({
    sources: { openmaptiles: { type: "vector" } },
    layers: [
      { id: "natural_earth", type: "raster" },
      { id: "poi_r1", type: "symbol", "source-layer": "poi" },
      { id: "highway-name-major", type: "symbol", "source-layer": "transportation_name" },
      { id: "label_country_1", type: "symbol", "source-layer": "place" },
      { id: "road_one_way_arrow", type: "symbol", "source-layer": "transportation" },
      { id: "building-3d", type: "fill-extrusion", "source-layer": "building" },
      { id: "label_village", type: "symbol", "source-layer": "place", minzoom: 9, paint: {} },
      { id: "water_name_point_label", type: "symbol", "source-layer": "water_name", paint: {} },
      { id: "building", type: "fill", "source-layer": "building", minzoom: 13, maxzoom: 14, paint: {} },
      { id: "highway-shield-non-us", type: "symbol", "source-layer": "transportation_name", filter: ["==", 1, 1] },
    ],
  });
  const byId = Object.fromEntries(style.layers!.map((layer) => [layer.id, layer]));
  const hidden = style.layers!.filter((layer) => layer.layout?.visibility === "none").map((layer) => layer.id);
  assert.equal(style.sources!.openmaptiles.maxzoom, BASEMAP_TILE_MAX_ZOOM);
  assert.deepEqual(hidden, ["natural_earth", "poi_r1", "highway-name-major", "label_country_1", "road_one_way_arrow", "building-3d"]);
  assert.deepEqual((byId.label_village.layout?.["text-field"] as unknown[])[1], ["get", "name:ro"]);
  assert.equal(byId.label_village.minzoom, 10);
  assert.equal(byId.water_name_point_label.layout?.visibility, undefined);
  assert.deepEqual([byId.building.minzoom, byId.building.maxzoom], [15, undefined]);
  assert.equal((byId["highway-shield-non-us"].filter as unknown[])[0], "all");
});
