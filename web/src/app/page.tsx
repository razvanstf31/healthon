import { existsSync } from "node:fs";
import path from "node:path";
import { LocScreen } from "@/components/loc/loc-screen";

/** „Locul meu”, primul ecran (docs/INTERFATA.md §4). */
export default function Page() {
  // Stratul „Industrie” apare singur când echipa adaugă fișierul; verificat aici, pe server, ca browserul să nu ceară un 404.
  return <LocScreen industry={existsSync(path.join(process.cwd(), "public/data/industrie.geojson"))} />;
}
