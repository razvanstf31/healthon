import sys,numpy as np,pandas as pd,warnings,lightgbm as lgb; warnings.filterwarnings('ignore')
from sklearn.ensemble import RandomForestClassifier,ExtraTreesClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import roc_auc_score,average_precision_score,brier_score_loss
d=pd.read_parquet(f'{sys.argv[1]}/m1.parquet'); F=['ND_Depth','tip','potabil']+[c for c in d if '_densitate' in c or c.startswith('bio') or c.endswith('km')]
X=d[F].fillna(d[F].median()); C=d[['Longitude','Latitude']]; XC=X.join(C)
g=(np.floor(d.Longitude/.5).astype(int).astype(str)+'_'+np.floor(d.Latitude/.5).astype(int).astype(str)); ug=g.unique()
for thr in [int(a) for a in sys.argv[2:]] or [25,50]:
  y=(d['median']>thr).astype(int).values; R={}
  for seed in range(5):
    f=dict(zip(ug,np.random.RandomState(seed).permutation(len(ug))%5)); k=g.map(f).values
    O={n:np.zeros(len(y)) for n in('KNN vecini','RF','RF+coord','media RF+KNN')}
    for i in range(5):
        a,b=k!=i,k==i; rf=lambda:RandomForestClassifier(300,min_samples_leaf=5,max_features=.4,n_jobs=5,random_state=seed)
        O['KNN vecini'][b]=KNeighborsClassifier(25,weights='distance').fit(C[a],y[a]).predict_proba(C[b])[:,1]
        O['RF'][b]=rf().fit(X[a],y[a]).predict_proba(X[b])[:,1]; O['RF+coord'][b]=rf().fit(XC[a],y[a]).predict_proba(XC[b])[:,1]
    O['media RF+KNN']=(O['RF+coord']+O['KNN vecini'])/2
    for n,o in O.items():
        t=np.argsort(-o)[:len(o)//10]; R.setdefault(n,[]).append((roc_auc_score(y,o),average_precision_score(y,o),y[t].mean()/y.mean(),brier_score_loss(y,o)))
  print('prag',thr,'prevalenta',y.mean().round(3),'brier const',(y.mean()*(1-y.mean())).round(4))
  for n,r in R.items(): print(f'  {n:14s} AUC {np.mean(r,0)[0]:.3f}±{np.std(r,0)[0]:.3f}  AP {np.mean(r,0)[1]:.3f}  lift top10% {np.mean(r,0)[2]:.2f}±{np.std(r,0)[2]:.2f}  Brier {np.mean(r,0)[3]:.4f}')
s=d[d['median']>50]; print('pe adancime:',d.assign(b=pd.cut(d.ND_Depth,[-1,10,20,50,1000]),h=d['median']>50).groupby('b').h.agg(['mean','size']).round(3).to_dict())
