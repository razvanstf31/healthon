import sys,pandas as pd
D=sys.argv[1]; sp=lambda d:d.assign(s=d.REF_AREA_2.str.extract(r'^(\d+)')[0].astype(int))
b=sp(pd.read_csv(f'{D}/ins/POP201D.csv')); w=sp(pd.read_csv(f'{D}/ins/GOS108A.csv'))
print(w.DESTINATIA_APEI_DISTRIBUITE.value_counts().to_dict()); b25=b[b.TIME_PERIOD==2025].set_index('s').OBS_VALUE
pop=sp(pd.read_csv(f'{D}/ins/POP107D_grupe_localitate.csv')); pt=pop[pop.TIME_PERIOD==2026].groupby('s').OBS_VALUE.sum()
print('UAT in pop',len(pt),'pop domiciliu',pt.sum(),'nasteri 2025',b25.sum(),'UAT cu nasteri',len(b25))
for yr in(2023,2024,2025):
    have=set(w[(w.TIME_PERIOD==yr)&(w.OBS_VALUE>0)].s); no=[s for s in pt.index if s not in have]
    print(yr,'UAT fara apa distribuita',len(no),'pop',pt.reindex(no).sum(),'nasteri',b25.reindex(no).sum())
ever=set(w[(w.TIME_PERIOD>=2021)&(w.OBS_VALUE>0)].s); no=[s for s in pt.index if s not in ever]; print('niciodata 2021-25',len(no),pt.reindex(no).sum(),b25.reindex(no).sum())
