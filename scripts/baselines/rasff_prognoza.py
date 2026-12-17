import sys,json,pandas as pd,numpy as np,lightgbm as lgb
from sklearn.metrics import mean_absolute_error,roc_auc_score,average_precision_score
d=pd.DataFrame([json.loads(l) for l in open(f'{sys.argv[1]}/alimente/rasff_notificari.jsonl')])
d['cat']=d.productCategory.map(lambda x:(x or {}).get('description'));d['risk']=d.riskDecision.map(lambda x:(x or {}).get('description'))
d['orig']=d.originCountries.map(lambda x:x[0]['isoCode'] if x else None)
d['m']=pd.to_datetime(d.ecValidationDate,dayfirst=True).dt.to_period('M'); d=d[(d.m>='2020-07')&(d.m<='2026-11')&(d.risk=='serious')]
t=d.groupby(['cat','orig','m']).size().unstack(fill_value=0).reindex(columns=pd.period_range('2020-07','2026-11',freq='M'),fill_value=0)
t=t[t.iloc[:,:54].sum(axis=1)>=12]; print('perechi categorie-origine',len(t),'luni',t.shape[1])
L=t.stack().rename('y').reset_index(); L.columns=['cat','orig','m','y']; G=L.groupby(['cat','orig']).y
for k in(1,2,3,12): L[f'l{k}']=G.shift(k)
for w in(3,6,12): L[f'r{w}']=G.transform(lambda s:s.shift(1).rolling(w).mean())
L['mo']=L.m.dt.month; L=L.dropna(); L['c']=L.cat.astype('category').cat.codes;L['o']=L.orig.astype('category').cat.codes
tr,te=L[L.m<'2025-07'],L[L.m>='2025-07']; F=[c for c in L if c[0] in'lr' and c[1:].isdigit()]+['mo','c','o']
m=lgb.LGBMRegressor(objective='poisson',n_estimators=250,learning_rate=.03,num_leaves=15,min_child_samples=40,verbose=-1,n_jobs=2).fit(tr[F],tr.y); p=m.predict(te[F])
for n,q in(('LGBM',p),('medie 12 luni',te.r12),('medie 3 luni',te.r3),('luna trecuta',te.l1)): print(f'{n:15s} MAE={mean_absolute_error(te.y,q):.3f} AUC(>=3 alerte)={roc_auc_score(te.y>=3,q):.3f} AP={average_precision_score(te.y>=3,q):.3f}')
print('test',len(te),'prevalenta >=3',(te.y>=3).mean())
