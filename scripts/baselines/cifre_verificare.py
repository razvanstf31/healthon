import sys,pandas as pd,json,glob
D=sys.argv[1]; sp=lambda d:d.assign(s=d.REF_AREA_2.str.extract(r'^(\d+)')[0].astype(int))
b=sp(pd.read_csv(f'{D}/ins/POP201D.csv')); w=sp(pd.read_csv(f'{D}/ins/GOS108A.csv')); p=sp(pd.read_csv(f'{D}/ins/POP107D_grupe_localitate.csv'))
p=p[p.TIME_PERIOD==2026]; print('grupe',p.AGE.unique()[:30],p.SEX.unique())
pt=p.groupby(['s','REF_AREA','REF_AREA_2']).OBS_VALUE.sum().reset_index(); have=set(w[(w.TIME_PERIOD==2025)&(w.OBS_VALUE>0)].s)
n=pt[~pt.s.isin(have)].sort_values('OBS_VALUE',ascending=False); print(n.head(12).to_string()); print(n.REF_AREA.value_counts().head(8).to_dict()); print('orase/municipii',n.REF_AREA_2.str.contains('ORAS |MUNICIPIU').sum())
b5=b[b.TIME_PERIOD==2025].set_index('s').OBS_VALUE; m=n[~n.REF_AREA_2.str.contains('ORAS |MUNICIPIU')]; print('doar comune',len(m),m.OBS_VALUE.sum(),b5.reindex(m.s).sum())
R=[]
for f in glob.glob(f'{D}/aer/openmeteo_aer_orar_*.json'):
    h=json.load(open(f))['hourly']; s=pd.Series(h['pm2_5'],index=pd.to_datetime(h['time'])).astype(float); dd=s['2025'].resample('D').mean()
    R.append((f.split('orar_')[1][:-5],s['2025'].mean(),(dd>15).sum(),s['2025'].notna().mean()))
a=pd.DataFrame(R,columns=['o','an','zile15','acop']).sort_values('an'); print(len(a),'peste 5:',(a.an>5).sum(),'peste 10:',(a.an>10).sum(),'acop min',a.acop.min()); print(a.tail(5).to_string(),a.head(3).to_string(),'mediana zile>15',a.zile15.median())
