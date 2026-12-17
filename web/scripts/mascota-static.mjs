// Copii fără clipit ale bufniței, servite la „Reduce Motion” (src/components/ui/mascot.tsx).
// Rulează după orice schimbare în public/mascota/: `node scripts/mascota-static.mjs`.
// Scoate <style> și pleoapele: fără CSS, pleoapa (scaleY(0) doar din stil) ar rămâne închisă peste ochi.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const dir = new URL("../public/mascota/", import.meta.url);
const out = new URL("static/", dir);
mkdirSync(out, { recursive: true });

for (const name of readdirSync(dir).filter((file) => file.endsWith(".svg"))) {
  const svg = readFileSync(new URL(name, dir), "utf8")
    .replace(/<style>[\s\S]*?<\/style>\n?/g, "")
    .replace(/<[^>]*class="pleoapa"[^>]*\/>\n?/g, "");
  if (/<style|pleoapa|animation/.test(svg)) throw new Error(`${name}: a rămas mișcare în copia statică`);
  writeFileSync(new URL(name, out), svg);
  console.log(`public/mascota/static/${name}`);
}
