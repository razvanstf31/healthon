"""Modelele RASFF gata de folosit: categoria produsului și tipul pericolului, din titlul alertei.

antreneaza: antrenează, măsoară pe test (fără nicio alegere făcută pe el) și salvează în <datasets>/_modele/rasff.joblib
prezice:    python scripts/modele/rasff_final.py prezice <datasets> "Salmonella in chicken from Poland"
"""
import json
import sys

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, f1_score
from sklearn.pipeline import make_pipeline, make_union
from sklearn.svm import LinearSVC

sys.path.insert(0, "scripts/antrenare")
CMD, D = sys.argv[1:3]


def model(C, m1, m2):
    return make_pipeline(make_union(TfidfVectorizer(ngram_range=(1, 2), min_df=m1, sublinear_tf=True),
                                    TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 4), min_df=m2, max_features=150000, sublinear_tf=True)),
                         LinearSVC(C=C, class_weight="balanced"))


if CMD == "antreneaza":
    norm = lambda s: s.astype(str).str.lower().str.replace(r"\s+", " ", regex=True).str.strip()
    cat = pd.concat([pd.read_csv(f"{D}/_antrenare/matei/rasff_{p}.csv") for p in ("antrenare", "validare")])
    te = pd.read_csv(f"{D}/_antrenare/matei/rasff_test_fara_etichete.csv").merge(pd.read_csv(f"{D}/_raspunsuri/rasff_test.csv"), on="id")
    mc = model(.3, 3, 5).fit(cat.titlu, cat.categorie); q = mc.predict(te.titlu)
    print("categorie, test", len(te), "acuratete", round(accuracy_score(te.categorie, q), 3), "macro-F1", round(f1_score(te.categorie, q, average="macro", zero_division=0), 3))
    per = pd.read_csv(f"{D}/_antrenare/matei/rasff_pericol_antrenare.csv"); mp = model(.5, 2, 2).fit(per.titlu, per.pericol)
    src = open("scripts/antrenare/pregateste_pericol.py").read(); ns = {}
    exec(src[src.index("GRUPE = {"):src.index("d = pd.read_csv")], ns)  # aceleași grupe ca la antrenare
    t = pd.read_csv("datasets_nou/alimente/rasff_etichete.csv"); t = t[(t.parte == "test") & t.tip_pericol.notna()]
    t = t[~t.tip_pericol.str.contains("|", regex=False) & ~norm(t.subiect).isin(set(norm(per.titlu)))]
    y = t.tip_pericol.map(ns["NR"]).fillna("altele").values; q = mp.predict(t.subiect); r = np.random.RandomState(0); B = []
    for _ in range(500):
        k = r.randint(0, len(y), len(y)); B.append((accuracy_score(y[k], q[k]), f1_score(y[k], q[k], average="macro", zero_division=0)))
    B = np.percentile(B, [2.5, 97.5], axis=0).round(3)
    print("pericol, test", len(y), "acuratete", round(accuracy_score(y, q), 3), B[:, 0].tolist(), "macro-F1", round(f1_score(y, q, average="macro", zero_division=0), 3), B[:, 1].tolist())
    print("majoritate", round(pd.Series(y).value_counts(normalize=True).iloc[0], 3), "| pe clase", {c: (int((y == c).sum()), round(float((q[y == c] == c).mean()), 2)) for c in sorted(set(y))})
    joblib.dump({"categorie": mc, "pericol": mp}, f"{D}/_modele/rasff.joblib"); print("salvat")
else:
    m = joblib.load(f"{D}/_modele/rasff.joblib")
    for t in sys.argv[3:]:
        print(json.dumps({"titlu": t, "produs": m["categorie"].predict([t])[0], "pericol": m["pericol"].predict([t])[0]}, ensure_ascii=False))
