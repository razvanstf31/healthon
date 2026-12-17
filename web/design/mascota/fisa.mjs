// Scrie fisa.html: toate variantele de mascotă pe o singură foaie, cea mai nouă rundă sus. Rulează: node fisa.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
const dir = new URL("./", import.meta.url);
// [titlu, subfolder, ipostaze, ipostaza de bază]
const ROUNDS = [
  ["Runda 3 — sănătate în general, privire spre utilizator", "v3/", ["privire", "salut", "nu-stiu"]],
  ["Runda 2 — privire spre utilizator", "v2/", ["privire", "salut", "nu-stiu"]],
  ["Runda 1 — din profil", "", ["neutru", "salut", "serios", "nu-stiu"]],
];
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const html = ROUNDS.map(([title, sub, poses]) => {
  const base = new URL(sub, dir);
  if (!existsSync(base)) return "";
  const variants = readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(new URL(`${d.name}/${poses[0]}.svg`, base))).map((d) => d.name);
  if (!variants.length) return "";
  return `<h1>${title}</h1>` + variants.map((v) => {
    const src = (p) => `${sub}${v}/${p}.svg`;
    const note = existsSync(new URL(`${v}/nota.md`, base)) ? readFileSync(new URL(`${v}/nota.md`, base), "utf8").trim() : "";
    const small = `<img src="${src(poses[0])}" width="32" alt=""><img src="${src(poses[0])}" width="48" alt="">`;
    return `<section><h2>${v}</h2><div class="poses">${poses.map((p) => `<figure><img src="${src(p)}" alt=""><figcaption>${p}</figcaption></figure>`).join("")}
    <div class="mici"><span>${small}</span><span class="alb">${small}</span></div></div>${note ? `<pre>${esc(note)}</pre>` : ""}</section>`;
  }).join("\n");
}).join("\n");
writeFileSync(new URL("fisa.html", dir), `<!doctype html><html lang="ro"><meta charset="utf-8"><title>Expozom — variante de mascotă</title>
<style>body{margin:0;padding:32px;background:#E9F2FB;color:#0A2540;font:16px/1.45 -apple-system,Inter,system-ui,sans-serif}h1{font-size:24px;margin:24px 0 16px}
section{background:#fff;border-radius:20px;padding:20px 24px;margin-bottom:16px}.poses{display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap}
figure{margin:0;width:200px;background:#E9F2FB;border-radius:14px;padding:8px}figure img{width:100%;display:block}figcaption{color:#47617C;text-align:center}
.mici{display:flex;flex-direction:column;gap:8px}.mici span{display:flex;gap:10px;align-items:flex-end;padding:8px 12px;border-radius:14px;background:#E9F2FB}.mici .alb{background:#fff;box-shadow:0 0 0 1px rgb(10 37 64/.08)}
h2{font-size:20px;margin:0 0 12px}pre{margin:12px 0 0;white-space:pre-wrap;font:inherit;color:#47617C}</style>${html}</html>`);
