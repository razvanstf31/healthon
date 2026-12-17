// Cautare in fise.json: fara diacritice, localitatile mari primele. cauta(fise, "stoenesti olt") -> cel mult 8 fise
const simplu = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function cauta(fise, text) {
  const cuvinte = simplu(text).split(" ").filter(Boolean);
  if (!cuvinte.length) return [];
  const exact = (f) => simplu(f.nume) === cuvinte.join(" ") || simplu(`${f.nume} ${f.judet}`) === cuvinte.join(" ");
  return fise
    .filter((f) => {
      const tot = simplu(`${f.nume} ${f.judet}`).split(" ");
      return simplu(f.nume).split(" ").some((w) => w.startsWith(cuvinte[0])) && cuvinte.every((c) => tot.some((w) => w.startsWith(c)));
    })
    .sort((a, b) => exact(b) - exact(a) || b.populatie - a.populatie)
    .slice(0, 8);
}
