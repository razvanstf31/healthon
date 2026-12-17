"""Descarca detaliile RASFF (contin pericolul, in product.findings). Se poate relua: sare peste ce exista deja.
Utilizare: python rasff_detalii.py <rasff_notificari.jsonl> <iesire.jsonl> [cate]   (intai cele legate de Romania, apoi aleatoriu)"""
import json,os,random,sys,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
src,out=sys.argv[1:3]; cate=int(sys.argv[3]) if len(sys.argv)>3 else 10**9
R=[json.loads(l) for l in open(src)]; random.Random(0).shuffle(R)
ro=lambda r:r['notifyingCountry']['isoCode']=='RO' or any(c['isoCode']=='RO' for c in r.get('originCountries') or [])
R.sort(key=lambda r:not ro(r)); gata=set()
if os.path.exists(out): gata={json.loads(l)['id'] for l in open(out)}
ids=[r['notifId'] for r in R[:cate] if r['notifId'] not in gata]
def ia(i):
    for k in range(3):
        try:
            with urllib.request.urlopen(f'https://webgate.ec.europa.eu/rasff-window/backend/public/notification/view/id/{i}/',timeout=30) as f: return json.load(f)
        except Exception: time.sleep(2*(k+1))
err=0
with open(out,'a') as f, ThreadPoolExecutor(4) as ex:  # 4 cereri simultane, sa nu incarcam serverul public
    for d in ex.map(ia,ids):
        if d: f.write(json.dumps(d,ensure_ascii=False)+'\n'); f.flush()
        else: err+=1
print('cerute',len(ids),'esuate',err)
