"""Golurile de monitorizare, expunerea cumulata, judetul ascuns, decesele prin tumori.
Utilizare: python goluri_si_cumul.py <datasets> <folder cu m1.parquet> <siruta,coord din Wikidata P843/P625>"""
import sys,numpy as np,pandas as pd
from sklearn.neighbors import BallTree,KNeighborsClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score
D,M,W=sys.argv[1:4]
def ins(f): d=pd.read_csv(f'{D}/ins/{f}.csv'); return d.assign(s=d.REF_AREA_2.str.extract(r'^(\d+)')[0].astype(int)) if 'REF_AREA_2' in d else d
pop=ins('POP107D_grupe_localitate'); u=pop[pop.TIME_PERIOD==2026].groupby(['s','REF_AREA','REF_AREA_2']).OBS_VALUE.sum().rename('pop').reset_index().set_index('s')
b=ins('POP201D'); u['nasteri']=b[b.TIME_PERIOD==2025].set_index('s').OBS_VALUE; u['nasteri']=u.nasteri.fillna(0)
for c,f in(('apa','GOS108A'),('gaz','GOS116A')):
    t=ins(f); u[c]=u.index.isin(t[(t.TIME_PERIOD==2025)&(t.OBS_VALUE>0)].s)
m=ins('SAN104B_localitate'); m=m[m.CATEGORY.str.contains('medici de familie')&(m.TIME_PERIOD==2025)]; u['mf']=u.index.isin(m[m.OBS_VALUE>0].s)
w=pd.read_csv(W); xy=w.coord.str.extract(r'Point\(([\d.-]+) ([\d.-]+)\)').astype(float); w['lon'],w['lat']=xy[0],xy[1]
w['s']=pd.to_numeric(w.s,errors='coerce'); u=u.join(w.dropna().drop_duplicates('s').set_index('s')[['lon','lat']]); print('UAT',len(u),'cu coordonate',u.lat.notna().sum())
d=pd.read_parquet(f'{M}/m1.parquet'); rad=np.radians
k=u.dropna(subset=['lat']).copy(); k['km']=BallTree(rad(d[['Latitude','Longitude']]),metric='haversine').query(rad(k[['lat','lon']].values))[0][:,0]*6371
print('distanta mediana la o statie km',k.km.median().round(1))
for r in(10,15,20):
    g=k[~k.apa&(k.km>r)]; print(f'GOL fara apa raportata si nicio statie la {r} km: UAT {len(g)} pop {g["pop"].sum():.0f} nasteri {g.nasteri.sum():.0f}; judete {g.REF_AREA.value_counts().head(4).to_dict()}')
for n,q in(('fara apa+gaz',~u.apa&~u.gaz),('fara apa+gaz+medic fam',~u.apa&~u.gaz&~u.mf),('fara medic fam',~u.mf)): print('CUMUL',n,q.sum(),int(u[q]['pop'].sum()),int(u[q].nasteri.sum()))
d['jud']=k.REF_AREA.values[BallTree(rad(k[['lat','lon']]),metric='haversine').query(rad(d[['Latitude','Longitude']].values))[1][:,0]]
F=['ND_Depth','tip','potabil']+[c for c in d if '_densitate' in c or c.startswith('bio') or c.endswith('km')]
X=d[F].fillna(d[F].median()).join(d[['Longitude','Latitude']]); C=d[['Longitude','Latitude']]; y=(d['median']>50).astype(int).values; o=np.zeros(len(y))
for j in d.jud.unique():
    a,t=(d.jud!=j).values,(d.jud==j).values
    o[t]=(RandomForestClassifier(200,min_samples_leaf=5,max_features=.4,n_jobs=6,random_state=0).fit(X[a],y[a]).predict_proba(X[t])[:,1]+KNeighborsClassifier(25,weights='distance').fit(C[a],y[a]).predict_proba(C[t])[:,1])/2
top=np.argsort(-o)[:len(o)//10]; print('JUDET ASCUNS global AUC',round(roc_auc_score(y,o),3),'lift top10%',round(y[top].mean()/y.mean(),2))
d['o'],d['y']=o,y; R=[(j,len(g),g.y.sum(),roc_auc_score(g.y,g.o)) for j,g in d.groupby('jud') if 3<=g.y.sum()<len(g)]; R=pd.DataFrame(R,columns=['jud','n','dep','auc']).sort_values('auc'); print('judete cu >=3 depasiri',len(R),'AUC median',R.auc.median().round(2),'sub 0.5:',(R.auc<.5).sum()); print(R.to_string(index=False))
# in interiorul judetului, cu date vecine: validare pe blocuri de 0,5 grade, medie pe 3 repetari
g=(np.floor(d.Longitude/.5).astype(int).astype(str)+'_'+np.floor(d.Latitude/.5).astype(int).astype(str)); ug=g.unique(); z=[]
for seed in range(3):
    f=g.map(dict(zip(ug,np.random.RandomState(seed).permutation(len(ug))%5))).values; p=np.zeros(len(y))
    for i in range(5):
        a,t=f!=i,f==i
        p[t]=(RandomForestClassifier(150,min_samples_leaf=5,max_features=.4,n_jobs=6,random_state=seed).fit(X[a],y[a]).predict_proba(X[t])[:,1]+KNeighborsClassifier(25,weights='distance').fit(C[a],y[a]).predict_proba(C[t])[:,1])/2
    q=pd.Series(p).groupby(d.jud.values).rank(pct=True,ascending=False)<=.2
    z.append((np.median([roc_auc_score(y[v],p[v]) for v in d.reset_index(drop=True).groupby('jud').groups.values() if 3<=y[v].sum()<len(v)]),y[q.values].mean()/y.mean(),q.sum(),y[q.values].sum()))
print('IN JUDET, date vecine: AUC median, lift top 20% din fiecare judet, probe, depasiri',np.round(np.mean(z,0),2),np.round(np.std(z,0),2))
t=pd.read_csv(f'{D}/ins/POP206C_judete.csv'); T=t[t.CLASIFICAREA_INTERNATIONALA_A_MALADIILOR.str.strip()=='Tumori']; print('tumori',T[T.TIME_PERIOD>=2018].groupby('TIME_PERIOD').OBS_VALUE.agg(['sum','size']).T.to_string()); print(T.REF_AREA.unique()[-6:])
