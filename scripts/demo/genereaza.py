"""Scrie app/public/date/{statii,goluri,locuri,produse}.json dupa docs/CONTRACT-DEMO.md.
Utilizare (din radacina proiectului):
  python scripts/demo/genereaza.py datasets datasets/_lucru/siruta.csv datasets/_lucru/off_ro.tsv app/public/date
off_ro.tsv: produse RO cu NOVA 4 extrase din dumpul Open Food Facts (vezi comanda din docs)."""
import sys, json, glob, os, numpy as np, pandas as pd
from sklearn.neighbors import BallTree
D, SIR, OFF, OUT = sys.argv[1:5]
os.makedirs(OUT, exist_ok=True)
rad = np.radians
ANAR = {"nume": "ANAR, 2020–2023", "url": "https://data.gov.ro/dataset/raportare-directiva-91-676-eec"}
OMETEO = {"nume": "Open-Meteo / CAMS, medie PM2.5 pe 2025 (valori modelate)", "url": "https://open-meteo.com/en/docs/air-quality-api"}

def nivel_apa(x): return "scazut" if x <= 25 else ("moderat" if x <= 50 else "ridicat")
def nivel_aer(x): return "scazut" if x <= 5 else ("moderat" if x <= 25 else "ridicat")
def ro(x, n=1): return f"{x:.{n}f}".replace(".", ",")
JUD = {"Bucuresti": "București", "Botosani": "Botoșani", "Braila": "Brăila", "Brasov": "Brașov", "Buzau": "Buzău", "Calarasi": "Călărași", "Dambovita": "Dâmbovița",
       "Galati": "Galați", "Iasi": "Iași", "Maramures": "Maramureș", "Mehedinti": "Mehedinți", "Mures": "Mureș", "Neamt": "Neamț", "Salaj": "Sălaj", "Timis": "Timiș",
       "Valcea": "Vâlcea", "Constanta": "Constanța", "Bistrita-Nasaud": "Bistrița-Năsăud", "Caras-Severin": "Caraș-Severin", "Arges": "Argeș", "Bacau": "Bacău",
       "Ialomita": "Ialomița", "Harghita": "Harghita", "Teleorman": "Teleorman"}
def jud(x): return JUD.get(x, x)
def titlu(s): return " ".join(w.capitalize() if w not in ("DE", "DIN", "LA", "SI") else w.lower() for w in s.split())

# ---------- statii ----------
st = pd.read_csv(f"{D}/apa/anar_nitrati_subterane_statii.csv", encoding="cp852")
st = st[~st.ND_WasRemoved].drop_duplicates("ND_NatStatCode")
v = pd.read_csv(f"{D}/apa/anar_nitrati_subterane_medii_anuale.csv")
y = v.groupby("ND_NatStatCode").ND_AvgAnnValue.median().rename("mg").reset_index()   # mediana mediilor anuale
d = st.merge(y, on="ND_NatStatCode").reset_index(drop=True)
statii = {"sursa": ANAR, "total": int(len(d)), "peste50": int((d.mg > 50).sum()),
          "statii": [{"lat": round(r.Latitude, 5), "lon": round(r.Longitude, 5), "mg": round(float(r.mg), 1),
                      "nivel": nivel_apa(r.mg), "adancime": (None if pd.isna(r.ND_Depth) else float(r.ND_Depth))} for r in d.itertuples()]}
tree = BallTree(rad(d[["Latitude", "Longitude"]].values), metric="haversine")
def aproape_statie(lat, lon):
    dist, i = tree.query(rad([[lat, lon]])); return d.iloc[i[0][0]], float(dist[0][0] * 6371)

# ---------- localitati INS ----------
def ins(f):
    t = pd.read_csv(f"{D}/ins/{f}.csv"); t["s"] = t.REF_AREA_2.str.extract(r"^(\d+)")[0].astype(int); return t
pop = ins("POP107D_grupe_localitate"); u = pop[pop.TIME_PERIOD == 2026].groupby(["s", "REF_AREA", "REF_AREA_2"]).OBS_VALUE.sum().rename("pop").reset_index().set_index("s")
b = ins("POP201D"); u["nasteri"] = b[b.TIME_PERIOD == 2025].set_index("s").OBS_VALUE; u["nasteri"] = u.nasteri.fillna(0)
g8 = ins("GOS108A"); u["apa"] = u.index.isin(g8[(g8.TIME_PERIOD == 2025) & (g8.OBS_VALUE > 0)].s)
w = pd.read_csv(SIR); xy = w.coord.str.extract(r"Point\(([\d.-]+) ([\d.-]+)\)").astype(float); w["lon"], w["lat"] = xy[0], xy[1]
w["s"] = pd.to_numeric(w.s, errors="coerce"); u = u.join(w.dropna().drop_duplicates("s").set_index("s")[["lon", "lat"]])
k = u.dropna(subset=["lat"]).copy()
k["km"] = tree.query(rad(k[["lat", "lon"]].values))[0][:, 0] * 6371
gol = k[~k.apa & (k.km > 10)].sort_values("pop", ascending=False)
goluri = {"total": int(len(gol)), "populatie": int(gol["pop"].sum()), "nasteri": int(gol.nasteri.sum()),
          "localitati": [{"nume": titlu(r.REF_AREA_2.split(" ", 1)[1]), "judet": jud(r.REF_AREA), "lat": round(r.lat, 4), "lon": round(r.lon, 4),
                          "populatie": int(r.pop), "km": round(r.km, 1)} for r in gol.itertuples()]}

# ---------- aer ----------
def pm25_2025(fisier):
    j = json.load(open(fisier)); h = pd.DataFrame({"t": j["hourly"]["time"], "p": j["hourly"]["pm2_5"]})
    h = h[h.t.str.startswith("2025")].dropna(); return float(h.p.mean()), len(h), (j["latitude"], j["longitude"])
orase = {}
for f in glob.glob(f"{D}/aer/openmeteo_aer_orar_*.json"):
    m, n, c = pm25_2025(f); orase[os.path.basename(f)[len("openmeteo_aer_orar_"):-5].replace("_", " ")] = (m, n, c)
oc = list(orase); otree = BallTree(rad([orase[o][2] for o in oc]), metric="haversine")
def oras_aproape(lat, lon):
    dist, i = otree.query(rad([[lat, lon]])); o = oc[i[0][0]]; return o, orase[o][0], float(dist[0][0] * 6371)

RADON = {"tip": "radon", "titlu": "Radon în locuință", "nivel": "necunoscut", "certitudine": "fara_date",
         "verdict": "Radon: necunoscut", "actiune": "Fără o măsurătoare nu putem spune nimic. Un test de radon în casă costă puțin și se face cu un dozimetru lăsat câteva luni.",
         "deCe": "Nu avem date de radon pe localități în setul de date folosit.", "valoare": None,
         "sursa": {"nume": "Nu există o sursă de date de radon în setul actual", "url": None}}
def apa_necunoscut(deCe):
    return {"tip": "apa", "titlu": "Apă din fântână", "nivel": "necunoscut", "certitudine": "fara_date", "verdict": "Apă din fântână: necunoscut",
            "actiune": "Nu avem date pentru acest loc. Nu înseamnă că apa e bună: testeaz-o înainte să o folosești pentru un bebeluș.",
            "deCe": deCe, "valoare": None, "sursa": ANAR}
def aer_strat(nume_oras, pm, km, pentru):
    nv = nivel_aer(pm); proprie = km < 5
    ve = {"ridicat": "Aer: peste limita UE", "moderat": "Aer: peste ghidul OMS", "scazut": "Aer: sub ghidul OMS"}[nv]
    return {"tip": "aer", "titlu": "Aer (PM2.5)", "nivel": nv, "certitudine": "modelat" if proprie else "estimat", "verdict": ve,
            "actiune": "În zilele cu aer încărcat, aerisește scurt și evită efortul în aer liber cu copiii mici." if nv != "scazut" else "Nu e nevoie de măsuri speciale.",
            "deCe": (f"Media PM2.5 pe 2025 în {nume_oras} a fost {ro(pm)} µg/m³ (valoare modelată), față de ghidul OMS de 5 și limita UE de 25." if proprie else
                     f"Nu avem date pentru {pentru}. Cel mai apropiat oraș cu date este {nume_oras}, la {ro(km, 0)} km: media PM2.5 pe 2025 a fost acolo {ro(pm)} µg/m³ (valoare modelată, nu măsurată în {pentru})."),
            "valoare": {"numar": round(pm, 1), "unitate": "µg/m³", "reper": "ghid OMS: 5 µg/m³; limita UE: 25 µg/m³"}, "sursa": OMETEO}
def aer_necunoscut(deCe):
    return {"tip": "aer", "titlu": "Aer (PM2.5)", "nivel": "necunoscut", "certitudine": "fara_date", "verdict": "Aer: necunoscut",
            "actiune": "Nu avem date de aer pentru acest loc.", "deCe": deCe, "valoare": None, "sursa": OMETEO}
RANK = {"ridicat": 0, "moderat": 1, "scazut": 2, "necunoscut": 3}
def ordon(s): return sorted(s, key=lambda x: RANK[x["nivel"]])

# București
bm, bn, _ = orase["Bucuresti"]
buc_apa = apa_necunoscut("Apa din rețeaua orașului nu are date pe adresă în setul nostru. Fântânile din București nu sunt monitorizate de stațiile ANAR din setul folosit.")
buc = {"id": "bucuresti", "nume": "București", "judet": "București", "lat": 44.43, "lon": 26.10, "populatie": int(u[u.REF_AREA == "Municipiul Bucuresti"]["pop"].sum()),
       "straturi": ordon([aer_strat("București", bm, 0, "București"), buc_apa, RADON])}

# sat-demo: Stoenesti (Olt), UAT 129095, in zona Stoenesti-Dăneasa
S = 129095; rs = u.loc[S]; sl, so = float(k.loc[S, "lat"]), float(k.loc[S, "lon"])
sta, skm = aproape_statie(sl, so)
assert skm <= 10 and sta.mg > 50
cod = sta.ND_NatStatCode
alta = d[d.ND_NatStatName.str.contains("STOENESTI-DANEASA") & (d.ND_NatStatCode != cod)]
extra = f" O a doua stație din zonă are mediana de {ro(float(alta.mg.iloc[0]), 0)} mg/l." if len(alta) else ""
sat_apa = {"tip": "apa", "titlu": "Apă din fântână", "nivel": nivel_apa(sta.mg), "certitudine": "estimat", "verdict": "Risc ridicat de nitrați",
           "actiune": "Nu o folosi pentru bebeluș până nu o testezi. Fierberea nu scoate nitrații.",
           "deCe": f"Stația de monitorizare din zonă ({sta.ND_NatStatName.title().replace("Stoenesti-Daneasa", "Stoenești–Dăneasa")}, adâncime {ro(float(sta.ND_Depth))} m), la {ro(skm)} km, are mediana pe 2020–2023 de {ro(float(sta.mg))} mg/l, peste limita legală de 50.{extra} Nu e o măsurătoare în fântânile din sat.",
           "valoare": {"numar": round(float(sta.mg), 1), "unitate": "mg/l", "reper": "limita legală: 50 mg/l"}, "sursa": ANAR}
o, pm, okm = oras_aproape(sl, so)
sat = {"id": "sat-demo", "nume": "Stoenești, zona Stoenești–Dăneasa", "judet": "Olt", "lat": round(sl, 4), "lon": round(so, 4), "populatie": int(rs["pop"]),
       "straturi": ordon([sat_apa, aer_strat(o, pm, okm, "Stoenești"), RADON])}

# loc fara date: o localitate din goluri, departe de orice oras cu date
gg = gol.copy(); gg["km_oras"] = [oras_aproape(a, b)[2] for a, b in zip(gg.lat, gg.lon)]
gg = gg[(gg["pop"] >= 1000) & (gg["pop"] <= 3500)].sort_values("km_oras", ascending=False)
LF = gg.iloc[0]; lfn = titlu(LF.REF_AREA_2.split(" ", 1)[1]); oo, _, okm2 = oras_aproape(LF.lat, LF.lon)
lf = {"id": "loc-fara-date", "nume": lfn, "judet": jud(LF.REF_AREA), "lat": round(float(LF.lat), 4), "lon": round(float(LF.lon), 4), "populatie": int(LF["pop"]),
      "straturi": [apa_necunoscut(f"INS nu raportează apă distribuită în {lfn}, iar cea mai apropiată stație ANAR cu date e la {ro(float(LF.km), 0)} km, peste limita de 10 km."),
                   aer_necunoscut(f"Nu avem date de aer pentru {lfn}; cel mai apropiat oraș din setul nostru ({oo}) e la {ro(okm2, 0)} km, prea departe ca să-l folosim."),
                   RADON]}
locuri = [buc, sat, lf]

# ---------- produse ----------
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "produse_part.py"), encoding="utf-8").read())

# ---------- validare ----------
NIV = {"ridicat", "moderat", "scazut", "necunoscut"}; CERT = {"masurat", "estimat", "modelat", "fara_date"}
assert statii["total"] == len(statii["statii"]) and all(s["nivel"] == nivel_apa(s["mg"]) for s in statii["statii"])
for l in locuri:
    assert [x["tip"] for x in l["straturi"]].count("radon") == 1
    assert [RANK[x["nivel"]] for x in l["straturi"]] == sorted(RANK[x["nivel"]] for x in l["straturi"])
    for s in l["straturi"]:
        assert s["nivel"] in NIV and s["certitudine"] in CERT and s["sursa"]["nume"]
        if s["nivel"] == "necunoscut": assert s["valoare"] is None and s["certitudine"] == "fara_date"
        if s["valoare"] and s["tip"] == "apa": assert s["nivel"] == nivel_apa(s["valoare"]["numar"])
        if s["valoare"] and s["tip"] == "aer": assert s["nivel"] == nivel_aer(s["valoare"]["numar"])
assert len(goluri["localitati"]) == goluri["total"]
assert sum(1 for p in produse if p["areDate"]) == 1 and sum(1 for p in produse if not p["areDate"]) == 1
assert all(p["nivel"] in NIV and p["marcaAscunsa"] for p in produse)
for nume, obj in (("statii", statii), ("goluri", goluri), ("locuri", locuri), ("produse", produse)):
    json.dump(obj, open(f"{OUT}/{nume}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("OK", statii["total"], statii["peste50"], goluri["total"], goluri["populatie"], goluri["nasteri"], "| aer Buc", round(bm, 1), "| sat", sta.mg, round(skm, 2), o, round(okm), round(pm, 1), "| gol", lfn, LF.REF_AREA, int(LF["pop"]), round(LF.km, 1))
