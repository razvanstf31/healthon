"""Ajuta solul (SoilGrids, 1 km) modelul de nitrati? Aceleasi blocuri spatiale ca nitrati_eval.py.
Utilizare: python nitrati_sol.py <folder cu m1.parquet> <datasets_nou>"""
import sys,glob,numpy as np,pandas as pd,rasterio
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import roc_auc_score
d=pd.read_parquet(f'{sys.argv[1]}/m1.parquet'); C=d[['Longitude','Latitude']]; pts=C.values.tolist(); sol=[]
for f in sorted(glob.glob(f'{sys.argv[2]}/geo/sol/*.tif')):
    n=f.split('/')[-1].split('_')[0]; sol.append(n)
    with rasterio.open(f) as r: v=np.array([x[0] for x in r.sample(pts)],float)
    v[v<=0]=np.nan; d[n]=v
print('statii fara sol',d[sol[0]].isna().sum())
B=['ND_Depth','tip','potabil']+[c for c in d if '_densitate' in c or c.startswith('bio') or c.endswith('km')]
V={'fara sol':d[B].join(C),'cu sol':d[B+sol].join(C)}; V={k:x.fillna(x.median()) for k,x in V.items()}
g=np.floor(d.Longitude/.5).astype(int).astype(str)+'_'+np.floor(d.Latitude/.5).astype(int).astype(str); ug=g.unique()
for thr in (25,50):
    y=(d['median']>thr).astype(int).values; R={k:[] for k in V}
    for seed in range(5):
        k=g.map(dict(zip(ug,np.random.RandomState(seed).permutation(len(ug))%5))).values
        for n,X in V.items():
            o=np.zeros(len(y))
            for i in range(5):
                a,b=k!=i,k==i
                o[b]=(RandomForestClassifier(200,min_samples_leaf=5,max_features=.4,n_jobs=6,random_state=seed).fit(X[a],y[a]).predict_proba(X[b])[:,1]+KNeighborsClassifier(25,weights='distance').fit(C[a],y[a]).predict_proba(C[b])[:,1])/2
            R[n].append((roc_auc_score(y,o),y[np.argsort(-o)[:len(o)//10]].mean()/y.mean()))
    for n,r in R.items(): print(thr,n,'AUC %.3f±%.3f lift %.2f±%.2f'%(np.mean(r,0)[0],np.std(r,0)[0],np.mean(r,0)[1],np.std(r,0)[1]),flush=True)
    print('   diferenta AUC pe repetari',np.round(np.array(R['cu sol'])[:,0]-np.array(R['fara sol'])[:,0],3))
