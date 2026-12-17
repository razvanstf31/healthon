"""Datele pentru scanare, citite de app/server: produse (Open Food Facts) și medicamente (ANMDMR).

Utilizare: python scripts/demo/scanare_date.py <off_ro.tsv> <nomenclator.xlsx> <folder de ieșire>
"""
import gzip
import json
import re
import sys

import pandas as pd

OFF, NOM, OUT = sys.argv[1:4]


def scrie(nume, obiect):
    with gzip.GzipFile(f"{OUT}/{nume}", "wb", mtime=0) as f:  # fără dată în fișier, ca să nu apară diferențe false în git
        f.write(json.dumps(obiect, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode())


o = pd.read_csv(OFF, sep="\t", dtype=str, on_bad_lines="skip", quoting=3)
o = o[o.code.str.fullmatch(r"\d{8,14}", na=False) & o.product_name.notna()].drop_duplicates("code", keep="last")
NUTR = ["sugars_100g", "salt_100g", "saturated-fat_100g", "fiber_100g"]
# Pe ecran apare felul produsului, nu marca. Ordinea contează: întâi ce e mai precis.
FEL = [("en:" + t, n) for t, n in {
    "breakfast-cereals": "Cereale", "crispbreads": "Pâine crocantă", "breads": "Pâine", "biscuits": "Biscuiți", "cakes": "Prăjituri", "chocolates": "Ciocolată",
    "chocolate-candies": "Bomboane de ciocolată", "candies": "Bomboane", "crisps": "Chipsuri", "bars": "Batoane", "ice-creams-and-sorbets": "Înghețată", "yogurts": "Iaurt",
    "cheeses": "Brânză", "milks": "Lapte", "butters": "Unt", "margarines": "Margarină", "plant-based-milk-alternatives": "Băutură vegetală", "dairy-desserts": "Desert cu lapte",
    "sausages": "Cârnați", "hams": "Șuncă", "prepared-meats": "Mezeluri", "pates": "Pate", "canned-fishes": "Conservă de pește", "fishes": "Pește", "meats": "Carne", "eggs": "Ouă",
    "pastas": "Paste", "rices": "Orez", "pizzas": "Pizza", "soups": "Supă", "sauces": "Sos", "honeys": "Miere", "jams": "Gem", "spreads": "Cremă tartinabilă",
    "nuts": "Nuci și semințe", "legumes": "Leguminoase", "sodas": "Suc carbogazos", "fruit-juices": "Suc de fructe", "energy-drinks": "Băutură energizantă", "waters": "Apă",
    "coffees": "Cafea", "teas": "Ceai", "beers": "Bere", "wines": "Vin", "dietary-supplements": "Supliment alimentar", "vegetable-oils": "Ulei", "flours": "Făină",
    "frozen-foods": "Produs congelat", "canned-foods": "Conservă", "dairies": "Lactate", "condiments": "Condimente", "snacks": "Gustări", "beverages": "Băutură", "meals": "Mâncare gata",
}.items()]
nr = lambda v: None if pd.isna(v) else round(float(v), 2)
P, complete = {}, 0
for r in o.to_dict("records"):
    nota = r["nutriscore_grade"] if r["nutriscore_grade"] in list("abcde") else None
    nova = int(float(r["nova_group"])) if pd.notna(r["nova_group"]) else None
    complete += bool(nota and nova)
    aditivi = [re.sub(r"^\w\w:", "", a).upper() for a in str(r["additives_tags"]).split(",") if re.fullmatch(r"en:e\d+\w*", a)] if pd.notna(r["additives_tags"]) else []
    tags = str(r["categories_tags"]).split(",") if pd.notna(r["categories_tags"]) else []
    fel = next((n for t, n in FEL if t in tags), None)
    P[r["code"].lstrip("0")] = [r["product_name"].strip()[:90], nota, nova, aditivi or None, *(nr(r[k]) for k in NUTR), fel, int("en:beverages" in tags)]
scrie("produse.json.gz", {"campuri": ["nume", "nutriscore", "nova", "aditivi", "zahar", "sare", "grasimi_saturate", "fibre", "fel", "bautura"], "produse": P})
print("produse cu nume", len(P), "| cu notă și NOVA", complete)

# P-RF, PRF, P6L, PR, PS, PRS = cu rețetă; OTC și S nu; orice altceva rămâne necunoscut
n = pd.read_excel(NOM, dtype=str)
cur = lambda s: re.sub(r"\s+", " ", re.sub(r"_x[0-9A-Fa-f]{4}_", " ", str(s))).strip() if pd.notna(s) else None
for c in n.columns:
    n[c] = n[c].map(cur)
n = n.astype(object).where(n.notna(), None)
M = {}
for r in n.to_dict("records"):
    k = (r["Denumire comerciala"], r["DCI"])
    m = M.setdefault(k, {"nume": k[0], "dci": k[1], "atc": r["Cod ATC"], "actiune": r["Actiune terapeutica"], "forme": set(), "prescriptie": set()})
    m["forme"].add(r["Forma farmaceutica"]); m["prescriptie"].add(r["Prescriptie"])
L = [m | {"forme": sorted(x for x in m["forme"] if isinstance(x, str)), "prescriptie": sorted(x for x in m["prescriptie"] if isinstance(x, str))} for m in M.values()]
scrie("medicamente.json.gz", {"actualizat": n["Data actualizare"].iloc[0], "medicamente": L})
print("medicamente", len(L), "|", pd.Series([p for m in L for p in m["prescriptie"]]).value_counts().to_dict())
