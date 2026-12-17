"""Luni de viata pierdute in medie din cauza PM2.5, metoda AQLI: 0,98 ani la fiecare 10 ug/m3 peste ghidul OMS (5).
Medie pe populatie pentru expunere pe toata viata, NU predictie individuala. Aer modelat (CAMS), media 2025.
Utilizare: python luni_aer.py <datasets> <iesire.json>"""
import glob,json,sys,pandas as pd
R=[]
for f in glob.glob(f'{sys.argv[1]}/aer/openmeteo_aer_orar_*.json'):
    h=json.load(open(f))['hourly']; m=pd.Series(h['pm2_5'],index=pd.to_datetime(h['time'])).astype(float)['2025'].mean()
    R.append((f.split('orar_')[1][:-5].replace('_',' '),round(m,1),round(max(0,m-5)*.098*12)))
d=pd.DataFrame(R,columns=['oras','pm25_2025','luni']).sort_values('pm25_2025',ascending=False); assert len(d)==42
d.to_json(sys.argv[2],orient='records',indent=1); print('mediana luni',d.luni.median())
