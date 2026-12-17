"""Extrage valorile pe județe din graficele cu bare (vectoriale) din rapoartele CNSCBT.

Pentru fiecare pagină: barele sunt sortate după x, scara vine din etichetele axei Y,
iar ordinea județelor din textul paginii (pdftotext -layout). Validare: suma vs N din titlu.
Utilizare: python scripts/extract_cnscbt_bars.py <pdf> [<pdf> ...]  -> CSV la stdout
"""
import re
import subprocess
import sys

import pdfplumber

JUDETE = ["Alba", "Arad", "Arges", "Bacau", "Bihor", "Bistrita", "Botosani", "Braila", "Brasov", "Bucuresti",
          "Buzau", "Calarasi", "Caras", "Cluj", "Constanta", "Covasna", "Dambovita", "Dolj", "Galati", "Giurgiu",
          "Gorj", "Harghita", "Hunedoara", "Ialomita", "Iasi", "Ilfov", "Maramures", "Mehedinti", "Mures", "Neamt",
          "Olt", "Prahova", "Salaj", "Satu Mare", "Sibiu", "Suceava", "Teleorman", "Timis", "Tulcea", "Valcea",
          "Vaslui", "Vrancea"]
PAT = re.compile("|".join(sorted((re.escape(j) for j in JUDETE), key=len, reverse=True)))


def page_charts(text):
    """Împarte textul paginii în blocuri de grafic: (titlu, N, [județe în ordine])."""
    charts, cur = [], None
    for line in text.splitlines():
        m = re.search(r"(BDA|.*)\s*-\s*(.+pe judete.*)", line.strip())
        if "pe judete" in line and ("distributie" in line or "incidenta" in line):
            cur = {"titlu": line.strip(), "n": None, "judete": []}
            charts.append(cur)
            continue
        if cur is None:
            continue
        n = re.search(r"\(N\s*=\s*(\d+)\)", line)
        if n:
            cur["n"] = int(n.group(1))
        cur["judete"] += PAT.findall(line)
    return [c for c in charts if len(c["judete"]) >= 40 and "clasificarea" not in c["titlu"]]


def extract(pdf_path):
    rows = []
    with pdfplumber.open(pdf_path) as pdf:
        for i, pg in enumerate(pdf.pages):
            text = subprocess.run(["pdftotext", "-layout", "-f", str(i + 1), "-l", str(i + 1), pdf_path, "-"],
                                  capture_output=True, text=True).stdout
            charts = page_charts(text)
            if not charts:
                continue
            bars = [r for r in pg.rects if r["height"] > 0.5 and r["width"] < 30 and r["x0"] > 115]
            ticks = [(float(w["text"]), w["top"]) for w in pg.extract_words()
                     if re.fullmatch(r"\d+", w["text"]) and w["x0"] < 115 and len(w["text"]) <= 5]
            # grupează barele pe grafice după baza (bottom) comună
            bases = sorted({round(b["bottom"]) for b in bars})
            groups = []
            for base in bases:
                g = [b for b in bars if abs(b["bottom"] - base) < 2]
                if len(g) >= 30 and not any(abs(base - gb) < 2 for gb, _ in groups):
                    groups.append((base, sorted(g, key=lambda r: r["x0"])))
            groups.sort()
            for chart, (base, g) in zip(charts, groups):
                # etichetele axei Y ale acestui grafic: deasupra bazei, cel mult 260pt
                tk = sorted([t for t in ticks if base - 260 < t[1] < base + 5], key=lambda t: t[1])
                if len(tk) < 2:
                    continue
                (v_hi, y_hi), (v_lo, y_lo) = tk[0], tk[-1]
                ppu = (y_lo - y_hi) / (v_hi - v_lo) if v_hi != v_lo else None
                if not ppu:
                    continue
                vals = [round(b["height"] / ppu, 1) for b in g]
                jud = chart["judete"][: len(vals)]
                total = round(sum(vals))
                ok = "" if chart["n"] is None or "incidenta" in chart["titlu"] else f"{total}/{chart['n']}"
                for j, v in zip(jud, vals):
                    rows.append((pdf_path.rsplit("/", 1)[-1], i + 1, chart["titlu"], j, v, ok))
    return rows


if __name__ == "__main__":
    print("fisier,pagina,grafic,judet,valoare,validare_suma")
    for f in sys.argv[1:]:
        for r in extract(f):
            print(",".join(f'"{x}"' if isinstance(x, str) else str(x) for x in r))
