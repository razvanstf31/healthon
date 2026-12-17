"""Pregătește datele pentru notebook-uri, cu aceeași împărțire pentru toți.

Etichetele de test NU ajung la cine antrenează: rămân în _raspunsuri/, iar scorul final
se calculează o singură dată, cu scripts/antrenare/evalueaza.py.
Utilizare: python scripts/antrenare/pregateste_date.py <datasets>
"""
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

D = Path(sys.argv[1])
OUT, ANS = D / "_antrenare", D / "_raspunsuri"
for p in (OUT / "matei", OUT / "rares", ANS):
    p.mkdir(parents=True, exist_ok=True)

# RASFF: aceeași tăiere temporală ca în scripts/baselines/rasff_text.py
d = pd.DataFrame([json.loads(l) for l in open(D / "alimente/rasff_notificari.jsonl")])
d["categorie"] = d.productCategory.map(lambda x: x.get("description") if isinstance(x, dict) else None)
d["t"] = pd.to_datetime(d.ecValidationDate, dayfirst=True)
d = d.dropna(subset=["subject"]).sort_values("t", kind="stable")
cut = d.t.quantile(0.85)
e = d.dropna(subset=["categorie"]).rename(columns={"subject": "titlu"})
tr, te = e[e.t < cut], e[e.t >= cut]
tr = tr[tr.categorie.map(tr.categorie.value_counts()) >= 10]
te = te[~te.titlu.isin(set(tr.titlu))].reset_index(drop=True)
te["id"] = te.index
# validarea: ultimele 12% din antrenare ca dată, fără titluri repetate
vcut = tr.t.quantile(0.88)
va, tr2 = tr[tr.t >= vcut], tr[tr.t < vcut]
va = va[~va.titlu.isin(set(tr2.titlu))]
tr2[["titlu", "categorie"]].to_csv(OUT / "matei/rasff_antrenare.csv", index=False)
va[["titlu", "categorie"]].to_csv(OUT / "matei/rasff_validare.csv", index=False)
te[["id", "titlu"]].to_csv(OUT / "matei/rasff_test_fara_etichete.csv", index=False)
te[["id", "categorie"]].to_csv(ANS / "rasff_test.csv", index=False)
print("RASFF taiere", cut.date(), "| antrenare", len(tr2), "validare", len(va), "test", len(te),
      "| categorii antrenare", tr2.categorie.nunique(), "test", te.categorie.nunique())
assert not set(te.titlu) & (set(tr2.titlu) | set(va.titlu))

# Noduli: setul public, fără etichetele de test
z = np.load(D / "medical/nodulemnist3d_64.npz")
np.savez_compressed(OUT / "rares/noduli_64_fara_etichete_test.npz",
                    **{k: z[k] for k in z.files if k != "test_labels"})
pd.DataFrame({"id": range(len(z["test_labels"])), "eticheta": z["test_labels"].ravel()}).to_csv(
    ANS / "noduli_test.csv", index=False)
print("Noduli", {k: z[k].shape for k in z.files}, "| suspecti in antrenare", round(float(z["train_labels"].mean()), 3))
