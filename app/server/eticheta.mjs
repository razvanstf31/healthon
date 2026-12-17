// Lista de ingrediente din poză -> semne de ultraprocesare, prin reguli pe care le putem explica.
import { simplu } from './text.mjs'

const SEMNE = [
  ['sirop de glucoză sau fructoză', /SIROP (DE )?(GLUCOZ|FRUCTOZ|PORUMB)|GLUCOSE[ -]?(FRUCTOSE)? ?SYRUP|FRUCTOSE SYRUP|CORN SYRUP/],
  ['zahăr invertit', /ZAHAR INVERTIT|INVERT(ED)? SUGAR/],
  ['maltodextrină sau dextroză', /MALTODEXTRIN|DEXTROZ|DEXTROSE/],
  ['ulei hidrogenat', /HIDROGENAT|HYDROGENATED/],
  ['amidon modificat', /AMIDON(URI)? (\w+ ){0,2}MODIFICAT|MODIFIED (\w+ )?STARCH/],
  ['proteine izolate sau hidrolizate', /(IZOLAT|HIDROLIZAT|CONCENTRAT) (PROTEIC|DE PROTEIN)|PROTEIN\w* (\w+ )?(HIDROLIZAT|IZOLAT)|PROTEIN (ISOLATE|CONCENTRATE)|HYDROLY[SZ]ED/],
  ['arome', /\bAROM(A|E|ATIZANT\w*)\b(?! (DE )?(FUM|COND))|FLAVOU?RING|\bFLAVOU?RS?\b/],
  ['emulgatori', /EMULSIFIANT|EMULGATOR|EMULSIFIER/],
  ['coloranți', /COLORANT|COLOU?RING|\bCOLOU?RS?:/],
  ['îndulcitori', /INDULCITOR|EDULCORANT|SWEETENER|ASPARTAM|ACESULFAM|SUCRALOZ|SUCRALOSE|ZAHARIN/],
  ['potențiator de aromă', /POTENTIATOR|FLAVOU?R ENHANCER|GLUTAMAT/],
]

// Pe ambalaje apar mai multe limbi. Luăm doar bucata în română, altfel în engleză.
export function listaIngrediente(randuri) {
  const t = simplu(randuri.map(r => r.t).join(' '))
  for (const re of [/INGREDIENTE\b/, /INGREDIENTS\b/]) {
    const i = t.search(re)
    if (i >= 0) return t.slice(i).replace(/^INGREDIENT\w+[ :.]*/, '').split(/VALORI NUTRITIONALE|DECLARATIE NUTRITIONALA|INFORMATII NUTRITIONALE|NUTRITION|A SE PASTRA|A SE CONSUMA|PRODUS IN|SASTOJ|SASTAV|OSSZETEV|ZUTATEN|STORE IN/)[0].slice(0, 1500)
  }
  return null
}

export function citesteEticheta(randuri) {
  const lista = listaIngrediente(randuri)
  if (!lista || lista.length < 15) return { gasit: false }
  const semne = SEMNE.filter(([, re]) => re.test(lista)).map(([n]) => n)
  const aditivi = [...new Set([...lista.matchAll(/\bE ?(\d{3,4})(?:[A-I]{1,3}|IV)?\b/g)].map(m => 'E' + m[1]).filter(e => +e.slice(1) >= 100 && +e.slice(1) <= 1525))]
  return { gasit: true, semne, aditivi, lungime: lista.length }
}

export function cardEticheta(r) {
  const baza = { cod: '', nume: 'Eticheta ta', brand: '', sursa: 'Citit din poza ta, cu reguli. Poate greși.' }
  if (!r.gasit) return { ...baza, are_date: false, verdict: { nivel: 'necunoscut', titlu: 'Nu am găsit lista de ingrediente' }, mesaj: 'Apropie camera de cuvântul „Ingrediente” și încearcă din nou.', buton: 'Fotografiază din nou' }
  const ultra = r.semne.length > 0
  return { ...baza, are_date: true,
    verdict: ultra ? { nivel: 'slab', titlu: 'Pare ultraprocesat' } : { nivel: 'necunoscut', titlu: 'Nu am găsit semne de ultraprocesare' },
    minusuri: r.semne.map(s => s.charAt(0).toUpperCase() + s.slice(1)), plusuri: [],
    neutre: [...(r.aditivi.length ? [`${r.aditivi.length === 1 ? 'Un aditiv scris cu cod' : `${r.aditivi.length} aditivi scriși cu cod`}: ${r.aditivi.slice(0, 8).join(', ')}`] : []),
      ...(ultra ? [] : ['Poate am citit doar o parte din etichetă.'])] }
}
