import sys,subprocess,io,pandas as pd,numpy as np,lightgbm as lgb
from sklearn.model_selection import train_test_split
from sklearn.metrics import f1_score,accuracy_score,confusion_matrix
# esantion 1 din 8 randuri
p=subprocess.Popen(f"zcat {sys.argv[1]}/alimente/openfoodfacts_products.csv.gz | awk 'NR==1||NR%8==0||/en:romania/' | cut -f1,11,23,41,43,54,59,60,90,93,94,131,147,151,155",shell=True,stdout=subprocess.PIPE)
d=pd.read_csv(p.stdout,sep='\t',quoting=3,low_memory=False,on_bad_lines='skip')
ro=d.countries_tags.fillna('').str.contains('en:romania'); r=d[ro]
print('rows',len(d),'RO',len(r),'RO cu nova',r.nova_group.notna().sum(),'RO ingrediente',r.ingredients_text.notna().sum(),'RO nutriscore',r.nutriscore_grade.isin(list('abcde')).sum())
print('global nova %',d.nova_group.notna().mean(),'ingrediente %',d.ingredients_text.notna().mean())
N=[c for c in d if c.endswith('_100g')]
e=d[d.nova_group.notna()&d[N].notna().sum(axis=1).ge(5)].copy(); e[N]=e[N].apply(pd.to_numeric,errors='coerce').clip(0,4000)
e['brand']=e.code.astype(str).str[:7]
from sklearn.model_selection import GroupShuffleSplit
e=e.sample(min(len(e),80000),random_state=0); y=e.nova_group.astype(int)
a,b=next(GroupShuffleSplit(1,test_size=.25,random_state=0).split(e,y,e.brand))
m=lgb.LGBMClassifier(n_estimators=250,learning_rate=.07,num_leaves=63,class_weight='balanced',verbose=-1,n_jobs=4).fit(e[N].iloc[a],y.iloc[a]);q=m.predict(e[N].iloc[b])
print('NOVA doar nutrienti n',len(e),'dist',y.value_counts(normalize=True).round(3).to_dict(),'acc',accuracy_score(y.iloc[b],q),'macroF1',f1_score(y.iloc[b],q,average='macro'),'bin NOVA4 F1',f1_score(y.iloc[b]==4,q==4)); print(confusion_matrix(y.iloc[b],q))
