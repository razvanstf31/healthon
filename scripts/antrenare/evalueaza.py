"""Scorul final pe test, o singură dată per fișier de predicții. Rezultatele rămân în jurnal.

Utilizare: python scripts/antrenare/evalueaza.py <datasets> predictii_matei.csv [predictii_rares_*.csv ...]
"""
import json
import sys
from datetime import datetime
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, f1_score, roc_auc_score

D = Path(sys.argv[1]) / "_raspunsuri"
JURNAL = D / "jurnal.json"
jurnal = json.loads(JURNAL.read_text()) if JURNAL.exists() else {}


def bootstrap(y, p, f, n=1000):
    r, v = np.random.RandomState(0), []
    for _ in range(n):
        k = r.randint(0, len(y), len(y))
        try:
            v.append(f(y[k], p[k]))
        except ValueError:
            pass
    return [round(float(q), 3) for q in np.nanpercentile(v, [2.5, 97.5])]


for cale in map(Path, sys.argv[2:]):
    if cale.name in jurnal:
        print(cale.name, "a fost deja evaluat:", jurnal[cale.name]["rezultat"], "(nu se evaluează a doua oară)")
        continue
    p = pd.read_csv(cale)
    rasff = "categorie" in p
    a = pd.read_csv(D / ("rasff_test.csv" if rasff else "noduli_test.csv"))
    if sorted(p.id) != sorted(a.id):
        print(cale.name, f"RESPINS: {len(p)} predicții, {len(a)} așteptate, sau id-uri greșite")
        continue
    m = a.merge(p, on="id", suffixes=("_real", "_prezis"))
    if rasff:
        y, q = m.categorie_real.values, m.categorie_prezis.values
        macro = lambda a, b: f1_score(a, b, average="macro", zero_division=0)
        rez = {"macro_f1": round(macro(y, q), 3), "interval_95": bootstrap(y, q, macro, 300),
               "acuratete": round(accuracy_score(y, q), 3), "reper": "SVM 0,67", "prag_de_pastrat": 0.72}
    else:
        y, q = m.eticheta.values, m.probabilitate.values
        rez = {"auc": round(roc_auc_score(y, q), 3), "interval_95": bootstrap(y, q, roc_auc_score),
               "acuratete": round(accuracy_score(y, q >= 0.5), 3), "reper": "ResNet-18 3D publicat: AUC 0,863"}
    jurnal[cale.name] = {"data": datetime.now().isoformat(timespec="seconds"), "rezultat": rez}
    print(cale.name, rez)
JURNAL.write_text(json.dumps(jurnal, indent=1, ensure_ascii=False))
