// The map loads MapLibre's worker from /maplibre/ (lib/map-config.ts › setWorkerUrl). The two files are copied from
// node_modules after install, not committed as symlinks: Vercel's Next adapter copies public/ and fails on a symlink
// that points back into node_modules ("Cannot copy … to a subdirectory of itself").
import { copyFileSync, mkdirSync, rmSync } from "node:fs";

const from = new URL("../node_modules/maplibre-gl/dist/", import.meta.url);
const to = new URL("../public/maplibre/", import.meta.url);
mkdirSync(to, { recursive: true });
for (const file of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) {
  rmSync(new URL(file, to), { force: true });
  copyFileSync(new URL(file, from), new URL(file, to));
}

// Datele de demo ale echipei stau în ../demo (sursa unică, scrisă de scripts/ din rădăcină). Aplicația le servește
// din public/data/, copiate aici la fiecare pornire și build, ca să nu existe două versiuni în repo.
const demo = new URL("../../demo/", import.meta.url);
const data = new URL("../public/data/", import.meta.url);
mkdirSync(data, { recursive: true });
for (const file of ["date.json", "statii.geojson", "goluri.geojson"]) copyFileSync(new URL(file, demo), new URL(file, data));

// Decodorul de coduri de bare pentru iPhone (ZXing în WebAssembly), servit de noi în loc de un CDN.
const zxing = new URL("../public/zxing/", import.meta.url);
mkdirSync(zxing, { recursive: true });
copyFileSync(new URL("../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm", import.meta.url), new URL("zxing_reader.wasm", zxing));
