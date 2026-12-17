// Felurile pe care le recunoaște modelul local. `en` e descrierea pentru SigLIP, `g` ce conține de obicei:
// L legume, F fructe, C cereale sau cartofi, P proteine, X prăjit, D dulce, M mezel sau carne procesată
export const FELURI = [
  ['Sarmale', 'sarmale, stuffed cabbage rolls with minced meat', 'LCP'], ['Mici', 'mititei, grilled minced meat rolls without casing', 'P'],
  ['Mămăligă cu brânză', 'mamaliga, yellow polenta with cheese and sour cream', 'CP'], ['Ciorbă de burtă', 'tripe soup with sour cream', 'P'],
  ['Ciorbă', 'borscht, sour vegetable soup with meat', 'LP'], ['Supă cu tăiței', 'clear chicken noodle soup', 'CP'],
  ['Salată de boeuf', 'olivier salad, diced vegetables with mayonnaise', 'LCP'], ['Papanași', 'papanasi, fried cheese doughnuts with sour cream and jam', 'CXD'],
  ['Cozonac', 'cozonac, sliced sweet braided bread with walnut filling', 'CD'], ['Zacuscă', 'zacusca, red pepper and eggplant vegetable spread', 'L'],
  ['Șnițel', 'breaded schnitzel', 'PX'], ['Cartofi prăjiți', 'french fries', 'CX'], ['Pizza', 'pizza', 'CP'], ['Paste cu sos', 'pasta with sauce', 'C'],
  ['Salată de legume', 'fresh vegetable salad', 'L'], ['Burger', 'hamburger in a bun', 'CP'], ['Orez', 'pilaf, cooked rice', 'C'], ['Omletă', 'omelette', 'P'],
  ['Ouă ochiuri', 'fried eggs sunny side up', 'P'], ['Clătite', 'crepes, thin rolled pancakes', 'CD'], ['Gogoși', 'doughnuts', 'CXD'], ['Pește', 'cooked fish', 'P'],
  ['Pui la cuptor', 'roast chicken', 'P'], ['Tocană', 'goulash, meat stew in red sauce', 'LP'], ['Fructe', 'fresh fruit salad', 'F'], ['Shaorma', 'shawarma wrap or kebab', 'CP'],
  ['Friptură', 'grilled steak', 'P'], ['Cârnați', 'sausages', 'M'], ['Piure de cartofi', 'mashed potatoes', 'C'], ['Fasole', 'baked beans stew', 'LP'], ['Sushi', 'sushi', 'CP'],
  ['Sandviș', 'sandwich', 'C'], ['Tort sau prăjitură', 'slice of cake', 'CD'], ['Înghețată', 'ice cream', 'D'], ['Cereale cu iaurt', 'granola bowl with yogurt and berries', 'CPF'],
  ['Platou cu brânză și mezeluri', 'platter of cold cuts and cheese', 'PM'], ['Plăcintă', 'baked pie with flaky pastry', 'CD'], ['Covrigi', 'pretzels', 'C'],
  ['Salată de vinete', 'mashed roasted eggplant salad', 'L'], ['Ardei umpluți', 'stuffed bell peppers', 'LCP'], ['Pâine', 'loaf of bread', 'C'], ['Legume la cuptor', 'roasted vegetables', 'L'],
].map(([nume, en, g]) => ({ nume, en, g }))
export const ALTCEVA = ['a person', 'an animal', 'a street or a landscape', 'a room with furniture', 'an open book or a document', 'a medicine box', 'a packaged product with a label', 'a phone or a computer']
