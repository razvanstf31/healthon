"""Ajută relieful și distanța până la apă modelul de nitrați? Aceleași blocuri spațiale ca nitrati_eval.py.
Utilizare: python nitrati_relief.py <m1.parquet> <elevation_3844.tif> <slope_3844.tif> <osm_water_lines.jsonl>"""
import json
import sys

import numpy as np
import pandas as pd
import rasterio
from rasterio.warp import transform
from rasterio.windows import from_bounds
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score
from sklearn.neighbors import BallTree, KNeighborsClassifier

d = pd.read_parquet(sys.argv[1]).reset_index(drop=True)
C = d[["Longitude", "Latitude"]]
with rasterio.open(sys.argv[2]) as e, rasterio.open(sys.argv[3]) as p:
    x, y_ = transform("EPSG:4326", e.crs, d.Longitude.tolist(), d.Latitude.tolist())
    d["altitudine"] = [v[0] for v in e.sample(list(zip(x, y_)))]
    d["panta"] = [v[0] for v in p.sample(list(zip(x, y_)))]
    for km in (1, 5):
        r = []
        for a, b, h in zip(x, y_, d.altitudine):
            w = e.read(1, window=from_bounds(a - km * 1000, b - km * 1000, a + km * 1000, b + km * 1000, e.transform), out_shape=(64, 64), boundless=True, fill_value=e.nodata or -9999).astype(float)
            w = w[(w > -100) & (w < 3000)]
            r.append((h - np.percentile(w, 5), np.percentile(w, 95) - np.percentile(w, 5)) if len(w) else (np.nan, np.nan))
        d[f"peste_vale_{km}"], d[f"relief_{km}"] = np.array(r).T
d.loc[(d.altitudine < -100) | (d.altitudine > 3000), "altitudine"] = np.nan
d.loc[(d.panta < 0) | (d.panta > 90), "panta"] = np.nan
apa = []
for l in open(sys.argv[4]):
    g = json.loads(l)["geometry"]
    for s in [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]:
        apa += s[::3]
apa = np.array(apa)[:, :2]
d["km_apa"] = BallTree(np.radians(apa[:, ::-1]), metric="haversine").query(np.radians(C[["Latitude", "Longitude"]].values))[0][:, 0] * 6371
NOI = ["altitudine", "panta", "peste_vale_1", "relief_1", "peste_vale_5", "relief_5", "km_apa"]
print(d[NOI].describe().loc[["count", "min", "50%", "max"]].round(2).to_string(), flush=True)

B = ["ND_Depth", "tip", "potabil"] + [c for c in d if "_densitate" in c or c.startswith("bio") or c.endswith("km") and c not in NOI]
V = {"fara relief": d[B].join(C), "cu relief": d[B + NOI].join(C)}
V = {k: v.fillna(v.median()) for k, v in V.items()}
g = np.floor(d.Longitude / .5).astype(int).astype(str) + "_" + np.floor(d.Latitude / .5).astype(int).astype(str)
ug = g.unique()
for thr in (50, 25):
    y, R = (d["median"] > thr).astype(int).values, {k: [] for k in V}
    for seed in range(5):
        k = g.map(dict(zip(ug, np.random.RandomState(seed).permutation(len(ug)) % 5))).values
        for n, X in V.items():
            o = np.zeros(len(y))
            for i in range(5):
                a, b = k != i, k == i
                o[b] = (RandomForestClassifier(300, min_samples_leaf=5, max_features=.4, n_jobs=4, random_state=seed).fit(X[a], y[a]).predict_proba(X[b])[:, 1]
                        + KNeighborsClassifier(25, weights="distance").fit(C[a], y[a]).predict_proba(C[b])[:, 1]) / 2
            R[n].append((roc_auc_score(y, o), y[np.argsort(-o)[:len(o) // 10]].mean() / y.mean()))
    for n, r in R.items():
        print(thr, n, "AUC %.3f±%.3f lift %.2f±%.2f" % (np.mean(r, 0)[0], np.std(r, 0)[0], np.mean(r, 0)[1], np.std(r, 0)[1]), flush=True)
    print("   diferenta AUC pe repetari", np.round(np.array(R["cu relief"])[:, 0] - np.array(R["fara relief"])[:, 0], 3), flush=True)
