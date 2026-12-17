"""Genereaza demo/fise.json: fisa de expunere pentru fiecare localitate (UAT) din Romania.
Utilizare: python fise.py <uat.parquet> <m1.parquet> <aer14.json> <siruta.csv> <iesire.json>"""
import json,sys,numpy as np,pandas as pd
from collections import Counter
from sklearn.neighbors import BallTree
u=pd.read_parquet(sys.argv[1]); st=pd.read_parquet(sys.argv[2]); aer=json.load(open(sys.argv[3]))
sir=pd.read_csv(sys.argv[4],sep=';',encoding='utf-8-sig',dtype=str); nume=dict(zip(sir.SIRUTA.astype(int),sir.DENLOC))
jud={r.JUD:r.DENLOC for r in sir[sir.NIV=='1'].itertuples()}; judet=dict(zip(sir.SIRUTA.astype(int),sir.JUD.map(jud)))
MIC={'De','Din','La','Cu','Pe','Sub','Lui','Cel','Al','Sau'}
def titlu(s):
    s=s.replace('Ş','Ș').replace('Ţ','Ț').replace('ş','ș').replace('ţ','ț')
    for p in('MUNICIPIUL ','ORAȘUL ','ORAȘ ','JUDEȚUL '): s=s.removeprefix(p)
    c=' '.join('-'.join(w.capitalize() for w in q.split('-')) for q in s.split()).split(' ')
    return ' '.join(w.lower() if i and w in MIC else w for i,w in enumerate(c))
ro=lambda x:f'{x:.1f}'.replace('.',',')
depasiri=lambda n:'O zi' if n==1 else f'{n} zile' if n<20 else f'{n} de zile'
T=BallTree(np.radians(st[['Latitude','Longitude']].values),metric='haversine'); no3=st['median'].values
KM=10; I,Dk=T.query_radius(np.radians(u[['lat','lon']].values),KM/6371,return_distance=True)
F=[]
for (s,r),ii,kk in zip(u.iterrows(),I,Dk):
    v=no3[ii]; retea=bool(r.apa)
    if len(v) and v.max()>25:
        j=v.argmax(); niv='ridicat' if v[j]>50 else 'moderat'
        x=f'O stație de monitorizare la {ro(kk[j]*6371)} km are {ro(v[j])} mg/l nitrați; limita e 50. Fântâna ta poate fi diferită.'; val=round(float(v[j]),1); cert='estimat'
    elif len(v): niv,val,cert='necunoscut',None,'estimat'; x=f'Nicio depășire la {"stația" if len(v)==1 else f"cele {len(v)} stații"} din {KM} km. Asta nu garantează fântâna ta.'
    else: niv,val,cert='necunoscut',None,'necunoscut'; x=f'Cea mai apropiată stație cu date e la {r.km:.0f} km. Nu știm cum e apa din fântâni.'
    apa=dict(strat='apa',eticheta='Apa din fântâni',nivel=niv,certitudine=cert,explicatie=x,valoare=val,unitate='mg/l nitrați' if val else None,perioada='2020–2023' if len(v) else None,sursa='ANAR' if len(v) else None)
    d=[a for a in aer.get(f'{round(r.lat,1)},{round(r.lon,1)}',[]) if a is not None]; n=sum(a>15 for a in d)
    if len(d)>=10: an='ridicat' if n>=7 else 'moderat' if n else 'scazut'; aers=dict(strat='aer',eticheta='Aer',nivel=an,certitudine='modelat',explicatie=f'{depasiri(n)} din {len(d)} {"a" if n==1 else "au"} depășit ghidul zilnic OMS de 15 µg/m³ PM2.5. Media: {ro(np.mean(d))} µg/m³.' if n else f'Nicio zi din {len(d)} nu a depășit ghidul zilnic OMS de 15 µg/m³ PM2.5.',valoare=None,unitate=None,perioada='2–15 decembrie 2026',sursa='Open-Meteo / CAMS')
    else: an='necunoscut'; aers=dict(strat='aer',eticheta='Aer',nivel=an,certitudine='necunoscut',explicatie='Nu avem date pentru acest loc.',valoare=None,unitate=None,perioada=None,sursa=None)
    radon=dict(strat='radon',eticheta='Radon',nivel='necunoscut',certitudine='necunoscut',explicatie='Nu avem măsurători pentru acest loc.',valoare=None,unitate=None,perioada=None,sursa=None)
    va=lambda t,a,dd,b='Unde o testez':dict(strat='apa',nivel=niv,titlu=t,actiune=a,detaliu=dd,buton=b)
    dac='' if not retea else 'Dacă ai fântână: '
    A=dict(strat='aer',nivel=an,titlu=f'Aerul: risc {an}',actiune='Verifică aerul înainte de sport afară.',detaliu='Mai ales dacă ai astm sau ești cu un copil mic.',buton='Vezi de ce')
    W=va('Apa din fântâni: risc ridicat',(dac+'nu o folosi pentru bebeluș până nu o testezi.').capitalize(),'Fierberea nu scoate nitrații.')
    if niv=='ridicat' and not retea: V=W
    elif an=='ridicat' and (retea or len(v)): V=A
    elif niv=='ridicat': V=W
    elif not retea and not len(v): V=va('Apa din fântâni: nu știm','Testeaz-o înainte să o dai unui bebeluș.',f'Cea mai apropiată stație cu date e la {r.km:.0f} km.')
    elif niv=='moderat': V=va('Apa din fântâni: risc moderat',(dac+'testeaz-o înainte să o dai unui bebeluș.').capitalize(),'Fierberea nu scoate nitrații.')
    elif an=='moderat': V=A
    else: V=dict(strat='apa',nivel='necunoscut',titlu='Niciun semnal în datele noastre',actiune='Dacă ai fântână, testeaz-o.',detaliu='Lipsa unui semnal nu înseamnă lipsa riscului.',buton='Unde o testez')
    o={'ridicat':0,'moderat':1,'necunoscut':2,'scazut':3}; L=sorted([apa,aers,radon],key=lambda q:(q['strat']!=V['strat'],o[q['nivel']]))
    F.append(dict(id=str(s),nume=titlu(nume[s]),judet=titlu(judet[s]),lat=round(r.lat,4),lon=round(r.lon,4),populatie=int(r['pop']),apa_retea_raportata=retea,gaze_raportate=bool(r.gaz),medic_familie_raportat=bool(r.mf),verdict=V,straturi=L,de_ce=('La INS apare apă distribuită în 2025.' if retea else 'La INS nu apare apă distribuită în 2025; poate fi și neraportare.')+f' Stații de nitrați în {KM} km: {len(v)}.'))
assert len(F)==len(u)==len({f['id'] for f in F}); assert not any(f['straturi'][i]['strat']=='apa' and f['straturi'][i]['nivel']=='scazut' for f in F for i in range(3))
json.dump(F,open(sys.argv[5],'w'),ensure_ascii=False,separators=(',',':'))
print(len(F),Counter((f['verdict']['strat'],f['verdict']['nivel']) for f in F)); print('aer',Counter(next(s['nivel'] for s in f['straturi'] if s['strat']=='aer') for f in F)); print('apa',Counter(next(s['nivel'] for s in f['straturi'] if s['strat']=='apa') for f in F))
