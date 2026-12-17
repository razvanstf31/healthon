"""ResNet-18 3D pe NoduleMNIST3D. Test atins o singura data, la final."""
import argparse, json, time, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from torchvision.models.video import r3d_18
from sklearn.metrics import roc_auc_score, roc_curve, brier_score_loss, confusion_matrix
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

ap = argparse.ArgumentParser()
ap.add_argument("--epochs", type=int, default=20)
ap.add_argument("--seeds", type=int, default=3)
ap.add_argument("--size", type=int, default=32)
ap.add_argument("--patience", type=int, default=6)
ap.add_argument("--incarca", action="store_true", help="foloseste greutatile salvate, fara reantrenare")
ap.add_argument("--no-test", action="store_true")
a = ap.parse_args()
OUT = "datasets/_modele/noduli"
dev = torch.device("mps" if torch.backends.mps.is_available() else "cpu")
d = np.load("datasets/medical/nodulemnist3d_64.npz")
def prep(x): return torch.tensor(x, dtype=torch.float32).reshape(-1, 1, 64, 64, 64) / 255.0
Xtr, Xva, Xte = prep(d["train_images"]), prep(d["val_images"]), prep(d["test_images"])
ytr, yva, yte = [d[k].ravel().astype(int) for k in ("train_labels", "val_labels", "test_labels")]
def rs(x): return F.interpolate(x, size=(a.size,) * 3, mode="trilinear", align_corners=False)
Rtr, Rva, Rte = rs(Xtr), rs(Xva), rs(Xte)
print("n", len(ytr), len(yva), len(yte), "pozitive", ytr.mean().round(3), yva.mean().round(3), yte.mean().round(3), "dev", dev, flush=True)

class Net(nn.Module):
    def __init__(s):
        super().__init__()
        m = r3d_18(weights=None)
        m.stem[0] = nn.Conv3d(1, 64, (3, 7, 7), (2, 2, 2), (1, 3, 3), bias=False)
        s.stem, s.l1, s.l2, s.l3, s.l4 = m.stem, m.layer1, m.layer2, m.layer3, m.layer4
        s.fc = nn.Linear(512, 1); s.drop = nn.Dropout(0.3)
    def forward(s, x):
        x = s.l4(s.l3(s.l2(s.l1(s.stem(x)))))
        return s.fc(s.drop(x.mean(dim=(2, 3, 4)))).squeeze(1)  # medie simpla, fara AdaptiveAvgPool3d

def augment(x):
    for ax in (2, 3, 4):
        if np.random.rand() < .5: x = x.flip(ax)
    k = np.random.randint(4); ax = [(2, 3), (2, 4), (3, 4)][np.random.randint(3)]
    x = torch.rot90(x, k, ax)
    sh = np.random.randint(-2, 3, 3)
    return torch.roll(x, tuple(int(i) for i in sh), (2, 3, 4))

@torch.no_grad()
def predict(m, X):
    m.eval(); out = []
    for i in range(0, len(X), 64): out.append(torch.sigmoid(m(X[i:i+64].to(dev))).cpu())
    return torch.cat(out).numpy()

def train(seed):
    torch.manual_seed(seed); np.random.seed(seed)
    m = Net().to(dev)
    if a.incarca:
        m.load_state_dict(torch.load(f'{OUT}/greutati_seed{seed}.pt')); return m, float(roc_auc_score(yva, predict(m, Rva)))
    opt = torch.optim.AdamW(m.parameters(), 1e-3, weight_decay=1e-2)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, 2e-3, total_steps=a.epochs * ((len(ytr) + 15) // 16))
    pw = torch.tensor(float((1 - ytr.mean()) / ytr.mean()), dtype=torch.float32, device=dev)
    best, bad, bp = -1, 0, None
    yt = torch.tensor(ytr, dtype=torch.float32)
    for ep in range(a.epochs):
        t = time.time(); m.train(); perm = torch.randperm(len(ytr)); tl = 0
        for i in range(0, len(perm), 16):
            idx = perm[i:i+16]
            if len(idx) < 2: continue
            xb = augment(Rtr[idx]).to(dev); yb = yt[idx].to(dev)
            loss = F.binary_cross_entropy_with_logits(m(xb), yb, pos_weight=pw)
            opt.zero_grad(); loss.backward(); opt.step(); sched.step(); tl += loss.item() * len(idx)
        auc = roc_auc_score(yva, predict(m, Rva))
        print(f"seed {seed} ep {ep+1} loss {tl/len(ytr):.3f} val_auc {auc:.3f} {time.time()-t:.1f}s", flush=True)
        if auc > best: best, bad = auc, 0; bp = {k: v.clone() for k, v in m.state_dict().items()}; 
        else:
            bad += 1
            if bad >= a.patience: break
    m.load_state_dict(bp); torch.save(bp, f"{OUT}/greutati_seed{seed}.pt")
    return m, best

def feats(X):
    x = X.reshape(len(X), -1).numpy(); c = X[:, 0, 20:44, 20:44, 20:44].reshape(len(X), -1).numpy()
    return np.stack([x.mean(1), x.std(1), (x > .3).mean(1), (x > .5).mean(1), (x > .7).mean(1),
                     c.mean(1), c.std(1), (c > .5).mean(1), np.percentile(x, 95, axis=1)], 1)

t0 = time.time(); models, vals = [], []
for s in range(a.seeds):
    m, b = train(s); models.append(m); vals.append(b)
print("timp antrenare s", round(time.time() - t0, 1), flush=True)
pva = np.mean([predict(m, Rva) for m in models], 0)
sc = StandardScaler().fit(feats(Xtr)); lr = LogisticRegression(class_weight="balanced", max_iter=1000).fit(sc.transform(feats(Xtr)), ytr)
lva = lr.predict_proba(sc.transform(feats(Xva)))[:, 1]
def thr90(y, p):
    fpr, tpr, th = roc_curve(y, p); ok = np.where(fpr <= 0.10)[0]; return float(th[ok[-1]])
th_net, th_lr = thr90(yva, pva), thr90(yva, lva)
print("val AUC retea", round(roc_auc_score(yva, pva),3), "baza", round(roc_auc_score(yva, lva),3), "prag", th_net, th_lr)
met = {"seeds": a.seeds, "size": a.size, "val_auc_per_seed": vals, "val_auc_ansamblu": float(roc_auc_score(yva, pva)),
       "val_auc_baza": float(roc_auc_score(yva, lva)), "prag_retea": th_net, "prag_baza": th_lr,
       "timp_antrenare_s": time.time() - t0}
if a.no_test:
    json.dump(met, open(f"{OUT}/metrici_val.json", "w"), indent=1); raise SystemExit
# ---- TEST: o singura data ----
pte = np.mean([predict(m, Rte) for m in models], 0); lte = lr.predict_proba(sc.transform(feats(Xte)))[:, 1]
rng = np.random.default_rng(0)
def report(y, p, th):
    boots = []
    for _ in range(2000):
        i = rng.integers(0, len(y), len(y))
        if y[i].min() != y[i].max(): boots.append(roc_auc_score(y[i], p[i]))
    pr = (p >= th).astype(int); tn, fp, fn, tp = confusion_matrix(y, pr).ravel()
    return {"auc": float(roc_auc_score(y, p)), "auc_ic95": [float(np.percentile(boots, 2.5)), float(np.percentile(boots, 97.5))],
            "acc": float((tp + tn) / len(y)), "sensibilitate": float(tp / (tp + fn)), "specificitate": float(tn / (tn + fp)),
            "brier": float(brier_score_loss(y, p)), "matrice_tn_fp_fn_tp": [int(tn), int(fp), int(fn), int(tp)], "prag": th}
met["test_retea"] = report(yte, pte, th_net); met["test_baza"] = report(yte, lte, th_lr)
json.dump(met, open(f"{OUT}/metrici.json", "w"), indent=1); print(json.dumps(met, indent=1))
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
fig, ax = plt.subplots(figsize=(5, 5))
for p, n, r in ((pte, "ResNet-18 3D", met["test_retea"]), (lte, "Regresie logistică (trăsături brute)", met["test_baza"])):
    f, t, _ = roc_curve(yte, p); ax.plot(f, t, lw=2, label=f"{n}, AUC {r['auc']:.2f}")
ax.plot([0, 1], [0, 1], "--", c="gray", lw=1); ax.set_xlabel("1 - specificitate"); ax.set_ylabel("Sensibilitate")
ax.set_title("NoduleMNIST3D, set de test (310 noduli)"); ax.legend(loc="lower right", fontsize=8); ax.grid(alpha=.3)
fig.tight_layout(); fig.savefig("docs/rezultate/noduli-roc.png", dpi=150)
