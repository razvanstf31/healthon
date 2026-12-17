"""Modelul final de nitrați, aplicat pe toate cele 3.181 de comune și orașe: unde testăm întâi.

Același model ca în scripts/baselines/nitrati_eval.py (media Random Forest + vecini), antrenat pe toate stațiile.
E o ordonare națională pe ZONE. În interiorul unui județ e aproape de hazard (AUC 0,55), deci nu ordonează sate vecine.
Utilizare: python scripts/modele/nitrati_prioritati.py <datasets> <datasets_nou> <demo/prioritati.json>
"""
import glob
import json
import sys
import warnings
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import rasterio
from rasterio.windows import from_bounds
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier

warnings.filterwarnings("ignore")
D, N, OUT = sys.argv[1:4]
CLASE = {10: "padure", 30: "pajiste", 40: "culturi", 50: "construit", 80: "apa"}
PLACI = glob.glob(f"{D}/geo/worldcover/*.tif") + glob.glob(f"{N}/geo/worldcover/*.tif")


def acoperire(pts):
    tiles, res = [rasterio.open(f) for f in PLACI], []
    for lo, la in pts:
        t = next((t for t in tiles if t.bounds.left <= lo < t.bounds.right and t.bounds.bottom <= la < t.bounds.top), None)
        rand = []
        for h in (.009, .045):
            if t is None:
                rand += [np.nan] * len(CLASE)
                continue
            a = t.read(1, window=from_bounds(lo - h * 1.4, la - h, lo + h * 1.4, la + h, t.transform), out_shape=(100, 100))
            rand += [(a == k).mean() / max((a > 0).mean(), .01) for k in CLASE]
        res.append(rand)
    return res


def trasaturi(lon, lat):
    pts, x = list(zip(lon, lat)), pd.DataFrame(index=range(len(lon)))
    for f in sorted(glob.glob(f"{D}/geo/glw4/*.tif")):
        with rasterio.open(f) as r:
            a = np.array([v[0] for v in r.sample(pts)], float)
        a[a < 0] = np.nan
        x[f.split("2015_")[1][:-4]] = a
    for b in ("1", "4", "12", "15", "17", "18"):
        with rasterio.open(f"/vsizip/{D}/geo/worldclim/wc2.1_2.5m_bio.zip/wc2.1_2.5m_bio_{b}.tif") as r:
            x["bio" + b] = [v[0] for v in r.sample(pts)]
    with ProcessPoolExecutor(6) as ex:
        w = sum(ex.map(acoperire, [pts[i:i + 100] for i in range(0, len(pts), 100)]), [])
    nume = [f"{k}_{n}" for n in ("1km", "5km") for k in CLASE.values()]
    return x.join(pd.DataFrame(w, columns=nume))


if __name__ == "__main__":
    d = pd.read_parquet(f"{N}/prelucrate/nitrati_trasaturi.parquet").reset_index(drop=True)
    F = ["ND_Depth", "tip", "potabil"] + [c for c in d if "_densitate" in c or c.startswith("bio") or c.endswith("km")]
    C, y, med = ["Longitude", "Latitude"], (d["median"] > 50).astype(int), d[F].median()
    # control: trăsăturile recalculate pentru stații trebuie să fie aceleași cu cele din antrenare
    k = d.sample(60, random_state=0); r = trasaturi(k.Longitude.values, k.Latitude.values)
    dif = max(np.nanmax(np.abs(r[c].values - k[c].values) / (np.abs(k[c].values) + 1)) for c in r)
    print("diferenta maxima fata de trasaturile din antrenare:", round(float(dif), 4)); assert dif < .01
    u = pd.read_parquet(f"{N}/prelucrate/uat.parquet").reset_index()
    x = trasaturi(u.lon.values, u.lat.values)
    knn = KNeighborsClassifier(25, weights="distance").fit(d[C], y)
    rf = [RandomForestClassifier(400, min_samples_leaf=5, max_features=.4, n_jobs=6, random_state=s).fit(d[F].fillna(med).join(d[C]), y) for s in range(3)]
    pc = u[["lon", "lat"]].set_axis(C, axis=1)

    def p(adancime):  # o fântână tipică: freatic, tip 1a (5-15 m), nepotabil în registrul ANAR
        z = x.assign(ND_Depth=adancime, tip=1, potabil=0)[F].fillna(med).join(pc)
        return (np.mean([m.predict_proba(z)[:, 1] for m in rf], 0) + knn.predict_proba(pc)[:, 1]) / 2
    u["p"] = p(10)
    for a in (6, 15):
        print(f"adancime {a} m in loc de 10: corelatia ordinii", round(u.p.corr(pd.Series(p(a)), method="spearman"), 3))
    u["rang"] = u.p.rank(ascending=False, method="first").astype(int)
    u["top"] = u.rang <= len(u) // 10
    fise = {int(f["id"]): f for f in json.load(open(Path(OUT).parent / "fise.json"))}
    u["nume"], u["jud"] = [fise[s]["nume"] for s in u.s], [fise[s]["judet"] for s in u.s]
    print("medie p", round(u.p.mean(), 3), "| top 10%: p de la", round(u.p[u.top].min(), 3), "la", round(u.p.max(), 3))
    print("judete in top 10%:", u[u.top].jud.value_counts().head(12).to_dict())
    f = u[~u.apa].copy(); f["nasteri"] = f.n25.fillna(0); f["scor"] = f.p * f.nasteri
    print("fara apa raportata:", len(f), "| in top 10% national:", int(f.top.sum()), "nasteri", int(f.nasteri[f.top].sum()), "oameni", int(f["pop"][f.top].sum()))
    print("din ele, fara statie la 10 km:", int((f.top & (f.km > 10)).sum()))
    lista = f[f.top].sort_values("scor", ascending=False)
    print(lista[["nume", "jud", "p", "nasteri", "pop", "km"]].head(15).round(2).to_string(index=False))
    Path(f"{D}/_modele").mkdir(exist_ok=True)
    joblib.dump({"rf": rf, "knn": knn, "coloane": F, "mediane": med}, f"{D}/_modele/nitrati.joblib")
    u[["s", "nume", "jud", "p", "rang", "apa", "n25", "km"]].to_csv(f"{D}/_lucru/nitrati_localitati.csv", index=False)
    json.dump([{"id": str(r.s), "nume": r.nume, "judet": r.jud, "lat": round(r.lat, 4), "lon": round(r.lon, 4), "populatie": int(r.pop), "nasteri_2025": int(r.nasteri),
                "km_pana_la_statie": round(r.km, 1), "motiv": "fără apă distribuită raportată, în zona cu risc estimat mai mare"
                + (", fără stație la 10 km" if r.km > 10 else "")} for r in lista.rename(columns={"pop": "populatie"}).assign(pop=lista["pop"]).itertuples()],
              open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
    print("scris", OUT, len(lista))
