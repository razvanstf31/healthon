import sys,json,pandas as pd,numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import make_pipeline,make_union
from sklearn.svm import LinearSVC
from sklearn.metrics import f1_score,accuracy_score
d=pd.DataFrame([json.loads(l) for l in open(f'{sys.argv[1]}/alimente/rasff_notificari.jsonl')])
g=lambda c:d[c].map(lambda x:x.get('description') if isinstance(x,dict) else None)
d['cat']=g('productCategory');d['risk']=g('riskDecision');d['cls']=g('notificationClassification');d['t']=pd.to_datetime(d.ecValidationDate,dayfirst=True)
d['orig']=d.originCountries.map(lambda x:x[0]['isoCode'] if x else None)
print(d.columns.tolist(),d.t.min(),d.t.max()); print(d.t.dt.year.value_counts().sort_index().to_dict()); print(d.risk.value_counts(dropna=False).to_dict()); print(d.cls.value_counts().to_dict()); print('categorii',d.cat.nunique(),d.cat.value_counts().head(8).to_dict())
print('RO notifica',d.notifyingCountry.map(lambda x:x['isoCode']=='RO').sum(),'RO origine',(d.orig=='RO').sum())
print('subiect duplicat',d.subject.duplicated().mean())
d=d.dropna(subset=['subject']).sort_values('t'); cut=d.t.quantile(.85); print('taiere temporala',cut)
for tgt in('cat','risk'):
    e=d.dropna(subset=[tgt]); 
    tr,te=e[e.t<cut],e[e.t>=cut]; tr=tr[tr[tgt].map(tr[tgt].value_counts())>=10]
    te=te[~te.subject.isin(set(tr.subject))]
    m=make_pipeline(make_union(TfidfVectorizer(ngram_range=(1,2),min_df=3,sublinear_tf=True),TfidfVectorizer(analyzer='char_wb',ngram_range=(3,4),min_df=5,max_features=150000,sublinear_tf=True)),LinearSVC(C=.3,class_weight='balanced')).fit(tr.subject,tr[tgt]); p=m.predict(te.subject)
    print(tgt,'train',len(tr),'test',len(te),'acc',round(accuracy_score(te[tgt],p),3),'macroF1',round(f1_score(te[tgt],p,average='macro'),3),'majoritate',round((te[tgt]==tr[tgt].mode()[0]).mean(),3))
print(d.subject.sample(12,random_state=1).to_string())
