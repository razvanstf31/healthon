import sys,glob,numpy as np,pandas as pd,rasterio,warnings; warnings.filterwarnings('ignore')
from rasterio.windows import from_bounds
from sklearn.model_selection import GroupKFold,KFold
from sklearn.metrics import r2_score,roc_auc_score,average_precision_score,mean_absolute_error
import lightgbm as lgb
from sklearn.ensemble import RandomForestRegressor
from sklearn.neighbors import KNeighborsRegressor
D=sys.argv[1]
st=pd.read_csv(f'{D}/apa/anar_nitrati_subterane_statii.csv',encoding='cp852')
st=st[~st.ND_WasRemoved].drop_duplicates('ND_NatStatCode')
v=pd.read_csv(f'{D}/apa/anar_nitrati_subterane_medii_anuale.csv')
y=v.groupby('ND_NatStatCode').ND_AvgAnnValue.agg(['median','count']).reset_index()
d=st.merge(y,on='ND_NatStatCode'); print('statii cu valori',len(d),'ani/stat',d['count'].mean(),'>50:',(d['median']>50).mean(),'>25:',(d['median']>25).mean())
pts=list(zip(d.Longitude,d.Latitude))
for f in sorted(glob.glob(f'{D}/geo/glw4/*.tif')):
    with rasterio.open(f) as r: a=np.array([x[0] for x in r.sample(pts)],float); a[a<0]=np.nan; d[f.split('2015_')[1][:-4]]=a
import zipfile
z=f'{D}/geo/worldclim/wc2.1_2.5m_bio.zip'
for n in zipfile.ZipFile(z).namelist():
    b=n.split('_')[-1][:-4]
    if b in('1','4','12','15','17','18'):
        with rasterio.open(f'/vsizip/{z}/{n}') as r: d['bio'+b]=[x[0] for x in r.sample(pts)]
W={10:'padure',30:'pajiste',40:'culturi',50:'construit',80:'apa'}
tiles=[rasterio.open(f) for f in glob.glob(f'{D}/geo/worldcover/*.tif')]
for name,h in(('1km',.009),('5km',.045)):
    res=[]
    for lo,la in pts:
        t=next((t for t in tiles if t.bounds.left<=lo<t.bounds.right and t.bounds.bottom<=la<t.bounds.top),None)
        if t is None: res.append([np.nan]*len(W)); continue
        w=from_bounds(lo-h*1.4,la-h,lo+h*1.4,la+h,t.transform)
        a=t.read(1,window=w,out_shape=(100,100)); res.append([(a==k).mean()/max((a>0).mean(),.01) for k in W])
    for i,k in enumerate(W.values()): d[f'{k}_{name}']=np.array(res)[:,i]
d['tip']=d.ND_StationType.astype('category').cat.codes; d['potabil']=d.ND_Drinking.astype(int)
d.to_parquet(f'{sys.argv[2]}/m1.parquet')
F=['ND_Depth','tip','potabil']+[c for c in d if '_densitate' in c or c.startswith('bio') or c.endswith('km')]
print('fara WorldCover (lat>48):',d.culturi_1km.isna().sum()); X=d[F].fillna(d[F].median()); Y=np.log1p(d['median']).values; hi=(d['median']>50).astype(int).values
g=(np.floor(d.Longitude/.5).astype(int).astype(str)+'_'+np.floor(d.Latitude/.5).astype(int).astype(str)).values
site=d.Longitude.round(3).astype(str)+d.Latitude.round(3).astype(str)
P=dict(n_estimators=300,learning_rate=.03,num_leaves=15,min_child_samples=15,subsample=.8,subsample_freq=1,colsample_bytree=.6,verbose=-1,n_jobs=4,random_state=0)
print('blocuri',len(set(g)),'locatii unice',site.nunique())
def run(nm,sp,mk,X):
    o=np.zeros(len(Y))
    for a,b in sp: o[b]=mk().fit(X.iloc[a],Y[a]).predict(X.iloc[b])
    print(f'{nm:38s} R2log={r2_score(Y,o):.3f} MAElog={mean_absolute_error(Y,o):.3f} AUC>50={roc_auc_score(hi,o):.3f} AP>50={average_precision_score(hi,o):.3f} top10%recall={hi[np.argsort(-o)[:len(o)//10]].sum()/hi.sum():.2f}'); return o
rnd=list(KFold(5,shuffle=True,random_state=0).split(X)); spa=list(GroupKFold(5).split(X,Y,g))
XY=d[['Longitude','Latitude']]
for n,s in(('random',rnd),('spatial',spa)):
    run(n+' KNN coord',s,lambda:KNeighborsRegressor(10,weights='distance'),XY)
    run(n+' RF',s,lambda:RandomForestRegressor(400,min_samples_leaf=3,max_features=.4,n_jobs=4,random_state=0),X)
    o=run(n+' LGBM',s,lambda:lgb.LGBMRegressor(**P),X)
print('baza AP =',hi.mean())
q={}
for al in(.1,.9):
    o=np.zeros(len(Y))
    for a,b in spa:o[b]=lgb.LGBMRegressor(objective='quantile',alpha=al,**P).fit(X.iloc[a],Y[a]).predict(X.iloc[b])
    q[al]=o
print('acoperire interval 80% spatial:',((Y>=q[.1])&(Y<=q[.9])).mean())
import shap
m=lgb.LGBMRegressor(**P).fit(X,Y); s=np.abs(shap.TreeExplainer(m).shap_values(X)).mean(0)
print(pd.Series(s,F).sort_values(ascending=False).head(12).round(3).to_string())
