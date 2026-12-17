"""Generează notebook-urile pentru Matei (mmBERT) și Rareș (MedSigLIP) în notebooks/.

Merg la fel în Colab, Kaggle sau local (NVIDIA, Mac sau doar procesor).
PROBA=1 în mediu rulează o variantă minusculă, doar ca să verificăm că tot codul merge.
"""
import json
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "notebooks"
OUT.mkdir(exist_ok=True)


def scrie(nume, celule):
    nb = {"nbformat": 4, "nbformat_minor": 5,
          "metadata": {"accelerator": "GPU", "colab": {"provenance": []}, "language_info": {"name": "python"},
                       "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"}},
          "cells": []}
    for i, (tip, text) in enumerate(celule):
        c = {"cell_type": tip, "id": f"c{i}", "metadata": {}, "source": text.strip("\n").splitlines(keepends=True)}
        if tip == "code":
            c |= {"execution_count": None, "outputs": []}
        nb["cells"].append(c)
    (OUT / nume).write_text(json.dumps(nb, ensure_ascii=False, indent=1))
    print("scris", OUT / nume)


PREGATIRE = '''
# 1. Pregătire: instalează doar ce lipsește și alege singur placa video
import importlib.util, subprocess, sys
lipsa = [p for m, p in {"torch": "torch", "torchvision": "torchvision", "transformers": "transformers", "pandas": "pandas",
                        "sklearn": "scikit-learn", "PIL": "pillow"}.items() if importlib.util.find_spec(m) is None]
if lipsa:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", *lipsa])
import json, os, time, random
from pathlib import Path
import numpy as np, pandas as pd, torch
PROBA = os.environ.get("PROBA") == "1"
DEV = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
random.seed(0); np.random.seed(0); torch.manual_seed(0)
print("Rulez pe:", torch.cuda.get_device_name(0) if DEV == "cuda" else DEV)
if DEV == "cpu":
    print("ATENȚIE: fără placă video durează foarte mult. În Colab: Runtime > Change runtime type > GPU, apoi Run all.")
'''

# ------------------------------------------------------------------ Matei
scrie("matei_mmbert_rasff.ipynb", [
    ("markdown", """
# Matei: mmBERT pe alertele alimentare RASFF

**Ce face:** citește titlul unei alerte și spune categoria produsului.
**De bătut:** macro-F1 **0,67** pe test (varianta simplă, SVM). Îl păstrăm doar dacă trece de **0,72**.

**Cum rulezi**
1. Colab: `Runtime > Change runtime type > GPU`.
2. `Run all`. Datele se descarcă singure (3 MB).
3. Îi trimiți lui Mario **`predictii_matei.csv`** și **`raport_matei.json`**.

Nu ai etichetele de test, intenționat: scorul final îl calculăm o singură dată, la Mario.
"""),
    ("code", PREGATIRE),
    ("code", '''
# 2. Datele
FISIERE = ["rasff_antrenare.csv", "rasff_validare.csv", "rasff_test_fara_etichete.csv"]
import urllib.request
SURSA = "https://raw.githubusercontent.com/razvanstf31/healthon/demo-si-modele/notebooks/date/"
for f in FISIERE:
    if not Path(f).exists():
        try:
            urllib.request.urlretrieve(SURSA + f, f)
        except Exception as e:
            raise RuntimeError(f"Nu pot descărca {f} ({e}). Ia-l de la Mario și pune-l lângă notebook.")
tr, va, te = (pd.read_csv(f) for f in FISIERE)
if PROBA:
    tr, va, te = tr.sample(96, random_state=0), va.sample(48, random_state=0), te.head(48)
CLASE = sorted(tr.categorie.unique()); NR = {c: i for i, c in enumerate(CLASE)}
va = va[va.categorie.isin(NR)]
print(len(tr), "antrenare |", len(va), "validare |", len(te), "test |", len(CLASE), "categorii")
'''),
    ("code", '''
# 3. Reperul simplu, pe aceeași validare. mmBERT trebuie să-l bată aici.
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import make_pipeline, make_union
from sklearn.svm import LinearSVC
from sklearn.metrics import f1_score, accuracy_score
svm = make_pipeline(make_union(
    TfidfVectorizer(ngram_range=(1, 2), min_df=1 if PROBA else 3, sublinear_tf=True),
    TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 4), min_df=1 if PROBA else 5, max_features=150000, sublinear_tf=True)),
    LinearSVC(C=0.3, class_weight="balanced")).fit(tr.titlu, tr.categorie)
p = svm.predict(va.titlu)
REPER = {"macro_f1": f1_score(va.categorie, p, average="macro"), "acuratete": accuracy_score(va.categorie, p)}
print("SVM pe validare:", {k: round(v, 3) for k, v in REPER.items()})
'''),
    ("code", '''
# 4. Modelul
from transformers import AutoTokenizer, AutoModelForSequenceClassification, get_linear_schedule_with_warmup
MODEL = "mmBERT-base" if Path("mmBERT-base/config.json").exists() else "jhu-clsp/mmBERT-base"
MODEL = os.environ.get("MODEL", MODEL)
EPOCI, LOT, LR, MAXLEN = (1 if PROBA else 4), (8 if PROBA else 32), 2e-5, 128
tok = AutoTokenizer.from_pretrained(MODEL)
model = AutoModelForSequenceClassification.from_pretrained(
    MODEL, num_labels=len(CLASE), dtype=torch.float32, attn_implementation="sdpa").to(DEV)

def loturi(df, amesteca):
    ordine = np.random.permutation(len(df)) if amesteca else np.arange(len(df))
    titluri = df.titlu.tolist(); y = df.categorie.map(NR).tolist() if "categorie" in df else None
    for i in range(0, len(df), LOT):
        k = ordine[i:i + LOT]
        x = tok([titluri[j] for j in k], truncation=True, max_length=MAXLEN, padding=True, return_tensors="pt").to(DEV)
        yield x, (torch.tensor([y[j] for j in k], device=DEV) if y else None)

def amp():
    return torch.autocast("cuda", dtype=torch.float16, enabled=DEV == "cuda")

@torch.no_grad()
def prezice(df):
    model.eval(); P = []
    for x, _ in loturi(df, False):
        with amp():
            P.append(model(**x).logits.float().softmax(-1).cpu())
    return torch.cat(P).numpy()
print("Model:", MODEL, "|", round(sum(p.numel() for p in model.parameters()) / 1e6), "milioane de parametri")
'''),
    ("code", '''
# 5. Antrenarea. Cea mai bună epocă, după validare, se salvează pe disc.
n = tr.categorie.map(NR).value_counts().reindex(range(len(CLASE))).values
ponderi = torch.tensor(np.sqrt(n.mean() / n), dtype=torch.float32, device=DEV)  # clasele rare contează mai mult
pierdere = torch.nn.CrossEntropyLoss(weight=ponderi)
opt = torch.optim.AdamW(model.parameters(), lr=LR, weight_decay=0.01)
pasi = EPOCI * -(-len(tr) // LOT)
plan = get_linear_schedule_with_warmup(opt, pasi // 10, pasi)
scala = torch.amp.GradScaler("cuda", enabled=DEV == "cuda")
istoric, bun, t0 = [], -1, time.time()
for ep in range(EPOCI):
    model.train(); suma = 0.0
    for i, (x, y) in enumerate(loturi(tr, True), 1):
        with amp():
            l = pierdere(model(**x).logits.float(), y)
        scala.scale(l).backward(); scala.unscale_(opt)
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        scala.step(opt); scala.update(); plan.step(); opt.zero_grad(set_to_none=True)
        suma += l.item()
        if i % 100 == 0:
            print(f"  epoca {ep + 1}, pas {i}/{pasi // EPOCI}, pierdere {suma / i:.3f}, {(time.time() - t0) / 60:.1f} min")
    q = prezice(va).argmax(1)
    f1 = f1_score(va.categorie, [CLASE[k] for k in q], average="macro")
    ac = accuracy_score(va.categorie, [CLASE[k] for k in q])
    istoric.append({"epoca": ep + 1, "macro_f1": f1, "acuratete": ac, "pierdere": suma / i})
    print(f"Epoca {ep + 1}: macro-F1 {f1:.3f}, acuratețe {ac:.3f} (SVM: {REPER['macro_f1']:.3f})")
    if f1 > bun:
        bun = f1; torch.save(model.state_dict(), "mmbert_cel_mai_bun.pt")
minute = (time.time() - t0) / 60
'''),
    ("code", '''
# 6. Predicțiile pentru test și raportul de trimis
model.load_state_dict(torch.load("mmbert_cel_mai_bun.pt", map_location=DEV))
P = prezice(te)
pd.DataFrame({"id": te.id, "categorie": [CLASE[k] for k in P.argmax(1)], "incredere": P.max(1).round(4)}).to_csv("predictii_matei.csv", index=False)
json.dump({"model": MODEL, "reper_svm_validare": REPER, "mmbert_validare": istoric, "cel_mai_bun_macro_f1_validare": bun,
           "minute": round(minute, 1), "placa": DEV, "epoci": EPOCI, "lot": LOT, "lr": LR, "proba": PROBA},
          open("raport_matei.json", "w"), indent=1, ensure_ascii=False)
print("GATA. mmBERT pe validare:", round(bun, 3), "| SVM:", round(REPER["macro_f1"], 3))
try:
    from google.colab import files
    files.download("predictii_matei.csv"); files.download("raport_matei.json")
except ImportError:
    print("Trimite-i lui Mario: predictii_matei.csv și raport_matei.json")
'''),
])

# ------------------------------------------------------------------ Rareș
scrie("rares_medsiglip_noduli.ipynb", [
    ("markdown", """
# Rareș: MedSigLIP pe noduli pulmonari

**Ce face:** modelul medical Google transformă imaginile CT în numere, fără să-l antrenăm, iar un clasificator simplu învață din ele dacă nodulul e suspect. Îl comparăm cu DINOv2, un model general, ca să vedem dacă partea „medicală” chiar ajută.
**De bătut:** AUC **0,863**, reperul publicat pentru ResNet-18 3D.

**Înainte, o singură dată, pentru MedSigLIP**
1. Cont pe huggingface.co, apoi „Agree” pe pagina [google/medsiglip-448](https://huggingface.co/google/medsiglip-448).
2. `Settings > Access Tokens`, un token de tip **Read**. Îl lipești când ți-l cere celula 2. Nu-l trimite nimănui.

Fără token, notebook-ul merge doar cu DINOv2.

**Cum rulezi**
1. Colab: `Runtime > Change runtime type > GPU`. Nu încarci nimic, datele vin direct de la Zenodo.
2. `Run all`.
3. Îi trimiți lui Mario toate fișierele **`predictii_rares_*.csv`** și **`raport_rares.json`**.

Etichetele spun cât de suspect li s-a părut nodulul radiologilor. **Nu** sunt diagnostice de cancer.
"""),
    ("code", PREGATIRE),
    ("code", '''
# 2. Accesul la MedSigLIP (opțional). Enter gol = continui doar cu DINOv2.
from getpass import getpass
TOKEN = os.environ.get("HF_TOKEN") or ("" if PROBA else getpass("Token Hugging Face (Enter pentru a sări): ").strip())
TOKEN = TOKEN or None
'''),
    ("code", '''
# 3. Datele: din folder, dacă există; altfel direct de la Zenodo (290 MB, CC BY 4.0)
import hashlib, urllib.request
LOCAL, PUBLIC = Path("noduli_64_fara_etichete_test.npz"), Path("nodulemnist3d_64.npz")
if not LOCAL.exists() and not PUBLIC.exists():
    print("Descarc setul..."); tmp = Path("descarcare.tmp")
    urllib.request.urlretrieve("https://zenodo.org/records/10519652/files/nodulemnist3d_64.npz?download=1", tmp)
    assert hashlib.md5(tmp.read_bytes()).hexdigest() == "c47c5b7d457bf6332200d2ea6d64ecd8", "Descărcare incompletă, rulează din nou celula"
    tmp.rename(PUBLIC)
z = np.load(LOCAL if LOCAL.exists() else PUBLIC)
X = {s: z[f"{s}_images"] for s in ("train", "val", "test")}
y = {s: z[f"{s}_labels"].ravel().astype(int) for s in ("train", "val")}   # etichetele de test nu se citesc
if PROBA:
    X = {s: v[:24] for s, v in X.items()}; y = {s: v[:24] for s, v in y.items()}
print({s: v.shape for s, v in X.items()}, "| suspecți în antrenare:", round(y["train"].mean(), 3))
'''),
    ("code", '''
# 4. Din fiecare nodul 3D luăm 9 imagini: trei felii din mijloc pe fiecare dintre cele trei direcții
from transformers import AutoConfig, AutoModel, AutoImageProcessor, SiglipVisionModel
def vederi(v):
    c = v.shape[0] // 2
    return np.stack([np.take(v, c + d, axis=a) for a in range(3) for d in (-4, 0, 4)])

@torch.no_grad()
def trasaturi(nume, token=None):
    cfg = AutoConfig.from_pretrained(nume, token=token)
    clasa = SiglipVisionModel if cfg.model_type.startswith("siglip") else AutoModel
    m = clasa.from_pretrained(nume, token=token, dtype=torch.float16 if DEV == "cuda" else torch.float32).to(DEV).eval()
    pr = AutoImageProcessor.from_pretrained(nume, token=token)
    latura = getattr(m.config, "image_size", 224) if clasa is SiglipVisionModel else 224
    med, dev = (torch.tensor(t, device=DEV).view(1, 3, 1, 1) for t in (pr.image_mean, pr.image_std))
    F, lot, t0 = {}, 4, time.time()
    for s, vol in X.items():
        R = []
        for i in range(0, len(vol), lot):
            im = torch.tensor(np.concatenate([vederi(v) for v in vol[i:i + lot]]), device=DEV).float()[:, None] / 255
            im = torch.nn.functional.interpolate(im, size=(latura, latura), mode="bicubic", align_corners=False).clamp(0, 1)
            e = m(pixel_values=((im.repeat(1, 3, 1, 1) - med) / dev).to(m.dtype)).pooler_output.float()
            e = e.view(-1, 9, e.shape[-1])
            R.append(torch.cat([e.mean(1), e.amax(1)], 1).cpu().numpy())
            if i % 200 == 0:
                print(f"  {nume}: {s} {i}/{len(vol)}, {(time.time() - t0) / 60:.1f} min")
        F[s] = np.concatenate(R)
    del m
    if DEV == "cuda": torch.cuda.empty_cache()
    return F

MODELE = {"dinov2": os.environ.get("DINO", "dinov2-base" if Path("dinov2-base/config.json").exists() else "facebook/dinov2-base")}
if TOKEN or os.environ.get("SIGLIP"):
    MODELE["medsiglip"] = os.environ.get("SIGLIP", "google/medsiglip-448")
F = {}
for k, nume in MODELE.items():
    try:
        F[k] = trasaturi(nume, TOKEN)
    except OSError as e:
        print("Nu am acces la", nume, "- ai apăsat Agree pe pagina modelului?", str(e)[:200])
if not F:
    raise RuntimeError("Niciun model nu s-a încărcat. Verifică internetul și tokenul, apoi rulează din nou celula.")
if TOKEN and "medsiglip" not in F:
    print("ATENȚIE: MedSigLIP nu a mers, continui doar cu DINOv2. Spune-i lui Mario.")
'''),
    ("code", '''
# 5. Clasificatorul. Setarea se alege prin validare încrucișată pe antrenare, apoi verificăm pe validare.
import warnings; warnings.filterwarnings("ignore", category=FutureWarning)
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.metrics import roc_auc_score
def clf(C): return make_pipeline(StandardScaler(), LogisticRegression(C=C, max_iter=3000, class_weight="balanced"))
if len(F) == 2:
    F["ambele"] = {s: np.concatenate([F[k][s] for k in list(MODELE)], 1) for s in X}
raport = {"placa": DEV, "proba": PROBA, "modele": MODELE, "rezultate": {}}
for k, f in F.items():
    cv = StratifiedKFold(5, shuffle=True, random_state=0)
    sc = {C: cross_val_score(clf(C), f["train"], y["train"], cv=cv, scoring="roc_auc").mean() for C in (1e-4, 1e-3, 1e-2, 1e-1, 1)}
    C = max(sc, key=sc.get)
    av = roc_auc_score(y["val"], clf(C).fit(f["train"], y["train"]).predict_proba(f["val"])[:, 1])
    final = clf(C).fit(np.concatenate([f["train"], f["val"]]), np.concatenate([y["train"], y["val"]]))
    pd.DataFrame({"id": range(len(f["test"])), "probabilitate": final.predict_proba(f["test"])[:, 1]}).to_csv(f"predictii_rares_{k}.csv", index=False)
    raport["rezultate"][k] = {"auc_cv_antrenare": sc[C], "auc_validare": av, "C": C}
    print(f"{k:10s} AUC validare încrucișată {sc[C]:.3f} | AUC validare {av:.3f}")
'''),
    ("code", '''
# 6. Raportul de trimis
json.dump(raport, open("raport_rares.json", "w"), indent=1, ensure_ascii=False)
de_trimis = ["raport_rares.json"] + [f"predictii_rares_{k}.csv" for k in F]
try:
    from google.colab import files
    for f in de_trimis: files.download(f)
except ImportError:
    print("Trimite-i lui Mario:", ", ".join(de_trimis))
print("GATA")
'''),
])
