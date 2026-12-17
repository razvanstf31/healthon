"""Fișierul de antrenare pentru al doilea model RASFF (tipul pericolului), fără nicio alertă din test.

Păstrează doar parte = antrenare, scoate titlurile care apar și în test și alertele fără pericol sau cu mai multe.
Utilizare: python scripts/antrenare/pregateste_pericol.py <rasff_etichete.csv> <datasets> <iesire.csv>
"""
import sys

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedGroupKFold, cross_val_predict
from sklearn.pipeline import make_pipeline, make_union
from sklearn.svm import LinearSVC

GRUPE = {
    "microbiologic": ["pathogenic micro-organisms", "non-pathogenic micro-organisms", "microbial contaminants (other)",
                      "biological contaminants", "parasitic infestation", "TSEs"],
    "pesticide": ["pesticide residues"],
    "toxine naturale": ["mycotoxins", "natural toxins (other)"],
    "metale": ["metals"],
    "compozitie si aditivi": ["composition", "food additives and flavourings", "novel food", "GMO / novel food", "genetically modified"],
    "contaminanti chimici": ["industrial contaminants", "environmental pollutants", "chemical contamination (other)",
                             "residues of veterinary medicinal products", "migration", "radiation"],
    "alergeni": ["allergens"],
}
NR = {t: g for g, ts in GRUPE.items() for t in ts}

d = pd.read_csv(sys.argv[1])
norm = lambda s: s.astype(str).str.lower().str.replace(r"\s+", " ", regex=True).str.strip()
test = set(norm(d[d.parte == "test"].subiect)) | set(norm(pd.read_csv(f"{sys.argv[2]}/_antrenare/matei/rasff_test_fara_etichete.csv").titlu))
a = d[d.parte == "antrenare"]
print("antrenare", len(a), "| scoase, titlu in test:", int(norm(a.subiect).isin(test).sum()))
a = a[~norm(a.subiect).isin(test)].dropna(subset=["tip_pericol", "subiect"])
a = a[~a.tip_pericol.str.contains("|", regex=False)]
a["pericol"] = a.tip_pericol.map(NR).fillna("altele")
out = a.rename(columns={"subiect": "titlu"})[["titlu", "pericol"]].reset_index(drop=True)
assert not set(norm(out.titlu)) & test
out.to_csv(sys.argv[3], index=False)
print("ramase", len(out), out.pericol.value_counts().to_dict())

svm = make_pipeline(make_union(TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True),
                               TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 4), min_df=2, sublinear_tf=True)),
                    LinearSVC(C=0.5, class_weight="balanced"))
for k in range(3):
    cv = StratifiedGroupKFold(5, shuffle=True, random_state=k)
    p = cross_val_predict(svm, out.titlu, out.pericol, cv=cv, groups=norm(out.titlu))
    print(f"SVM, 5 parti, repetarea {k}: macro-F1 {f1_score(out.pericol, p, average='macro'):.3f} acuratete {accuracy_score(out.pericol, p):.3f}")
f = f1_score(out.pericol, p, average=None, labels=sorted(out.pericol.unique()))
print("pe clase:", dict(zip(sorted(out.pericol.unique()), np.round(f, 2).tolist())), "| majoritate", round(out.pericol.value_counts(normalize=True).iloc[0], 3))
