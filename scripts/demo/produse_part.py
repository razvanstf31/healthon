# Produsele demo. Produs 1: din Open Food Facts (cod 5941017010109, RO, NOVA 4), marca ascunsa.
# Valorile se citesc din off_ro.tsv, nu sunt scrise de mana.
_o = pd.read_csv(OFF, sep="\t", dtype=str); _o = _o[_o.code == "5941017010109"].iloc[0]
_zah, _sat, _sare, _fib = (float(_o["sugars_100g"]), float(_o["saturated-fat_100g"]), float(_o["salt_100g"]), float(_o["fiber_100g"]))
assert _o.nova_group == "4" and "palm oil" in _o.ingredients_text
_ad = [a.replace("en:", "").upper() for a in _o.additives_tags.split(",")]
_minusuri = [f"zahăr mult: {ro(_zah)} g la 100 g", f"grăsimi saturate: {ro(_sat)} g la 100 g",
             "ulei de palmier printre primele ingrediente", f"{len(_ad)} aditivi ({', '.join(_ad)})", "Nutri-Score E în Open Food Facts"]
produse = [
 {"id": "napolitane-crema", "nume": "Napolitane cu cremă de cacao", "marcaAscunsa": True, "areDate": True, "nivel": "ridicat",
  "verdict": "Ultraprocesat", "actiune": "Mai rar, nu zilnic, mai ales pentru copiii mici.",
  "minusuri": _minusuri, "plusuri": [],
  "nova": 4, "aditivi": len(_ad),
  "ingrediente": _o.ingredients_text.strip(" ,."), "nutrienti": {"energieKcal": float(_o["energy-kcal_100g"]), "grasimi": float(_o["fat_100g"]), "grasimiSaturate": _sat, "zaharuri": _zah, "fibre": _fib, "proteine": float(_o["proteins_100g"]), "sare": _sare, "per": "100 g"},
  "alternative": [{"nume": "Biscuiți simpli, fără cremă", "motiv": "mai puțin zahăr și fără ulei de palmier adăugat în cremă; verifică eticheta"},
                  {"nume": "Fructe proaspete sau uscate, fără zahăr adăugat", "motiv": "fără aditivi și fără zahăr adăugat"}],
  "sursa": {"nume": "Open Food Facts", "url": "https://world.openfoodfacts.org/product/" + _o.code}},
 {"id": "produs-necunoscut", "nume": "Produs negăsit în baza de date", "marcaAscunsa": True, "areDate": False, "nivel": "necunoscut",
  "verdict": "Necunoscut", "actiune": "Nu avem date despre acest produs. Citește eticheta: lista de ingrediente și aditivii (E-urile).",
  "minusuri": [], "plusuri": [], "nova": None, "aditivi": None, "ingrediente": None, "nutrienti": None, "alternative": [],
  "sursa": {"nume": "Open Food Facts", "url": "https://world.openfoodfacts.org"}},
]
