"""Transforma detaliile RASFF in CSV de antrenare: un rand pe notificare, cu pericolele separate prin |.
Utilizare: python rasff_etichete.py <rasff_detalii.jsonl> <iesire.csv>"""
import csv,json,sys
n=gol=0
with open(sys.argv[2],'w',newline='') as f:
    w=csv.writer(f); w.writerow(['id','data','subiect','categorie_produs','tip_pericol','substanta'])
    for l in open(sys.argv[1]):
        r=json.loads(l); p=r.get('product') or {}; c=[x.get('findingCatalogue') or {} for x in p.get('findings') or []]
        u=lambda k:'|'.join(sorted({(x.get(k) or '').strip() for x in c}-{''}))
        n+=1; gol+=not u('findingType')
        w.writerow([r['id'],r.get('ecValidationDate'),(r.get('subject') or '').strip(),(p.get('productCategory') or {}).get('description'),u('findingType'),u('substanceNaf')])
print('randuri',n,'fara pericol',gol)
