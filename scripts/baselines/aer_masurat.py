"""PM2.5 masurat la statiile oficiale in 2025 (EEA E1a), statii cu cel putin 75% din zile.
Utilizare: python aer_masurat.py <datasets_nou>"""
import glob,sys,pandas as pd
d=pd.concat([pd.read_parquet(f) for f in glob.glob(f'{sys.argv[1]}/aer/eea_masurat/PM2.5/*.parquet')]); d['Value']=pd.to_numeric(d.Value)
d=d[d.Validity.isin([1,2,3])&(d.Start>='2025-01-01')&(d.Start<'2026-01-01')].drop_duplicates(['Samplingpoint','Start'])
g=d.groupby('Samplingpoint').Value.agg(['mean','size']); g=g[g['size']>=274]
print('puncte de masurare',len(g),'peste 5:',(g['mean']>5).sum(),'peste 10:',(g['mean']>10).sum(),'mediana',round(g['mean'].median(),1))
print('statii distincte',g.index.str.extract(r'(RO\d{4}[A-Z])')[0].nunique(),'| Verification',d.Verification.value_counts().to_dict())
