import { fromDemo, NO_DATA, type DemoProduct } from "@/lib/food/demo";
import { toLookupCode } from "@/lib/food/gtin";
import { estimateNova, matchAlerts } from "@/lib/food/models";
import type { OffProduct, ProductResult, ProductSummary } from "@/lib/food/types";
import { judge } from "@/lib/food/verdict";
// Copia făcută la build din demo/date.json: produsele de pe scenă merg și fără internet.
import demoData from "../../../../../public/data/date.json";

const DEMO = demoData.produse as DemoProduct[];

// Doar câmpurile folosite; verificate pe un răspuns real API v2 (17.12.2026).
const FIELDS =
  "code,product_name,product_name_ro,brands,quantity,nova_group,nutrient_levels,additives_n,additives_tags,nutriments,nutriscore_grade,image_front_small_url,last_modified_t";

// Open Food Facts cere un User-Agent care spune cine întreabă.
const USER_AGENT = "Expozom-web/0.1 (demo hackathon)";

function reply(result: ProductResult, status = 200) {
  return Response.json(result, { status, headers: { "Cache-Control": status === 200 ? "public, max-age=600" : "no-store" } });
}

export async function GET(_request: Request, { params }: { params: Promise<{ cod: string }> }) {
  const code = toLookupCode((await params).cod);
  if (!code) return reply({ status: "error", message: "Codul nu e valid. Verifică cifrele de sub bare." }, 400);

  const demo = DEMO.find((p) => p.cod === code);
  if (demo) return reply({ ...fromDemo(demo), alerts: await matchAlerts({ code, name: demo.nume, brand: demo.brand }) });

  let body: { status?: number; product?: OffProduct };
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FIELDS}`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 3600 },
    });
    if (response.status === 404) return reply({ status: "not_found", code });
    if (!response.ok) throw new Error(`Open Food Facts ${response.status}`);
    body = await response.json();
  } catch {
    return reply({ status: "error", code, message: "Open Food Facts nu răspunde acum. Încearcă din nou peste un minut." }, 502);
  }
  const product = body.product;
  if (body.status !== 1 || !product) return reply({ status: "not_found", code });

  const name = product.product_name_ro?.trim() || product.product_name?.trim() || "Produs fără nume";
  const brand = product.brands?.trim() || undefined;
  // M6 completează NOVA doar unde lipsește și sunt măcar 5 valori nutriționale, ca la antrenare (scripts/baselines/nova.py).
  const nutrients = Object.fromEntries(
    Object.entries(product.nutriments ?? {}).filter((entry): entry is [string, number] => entry[0].endsWith("_100g") && typeof entry[1] === "number"),
  );
  const [novaEstimate, alerts] = await Promise.all([
    product.nova_group === undefined && Object.keys(nutrients).length >= 5 ? estimateNova(nutrients) : null,
    matchAlerts({ code, name, brand }),
  ]);

  const summary: ProductSummary = {
    code,
    name,
    brand,
    quantity: product.quantity?.trim() || undefined,
    imageUrl: product.image_front_small_url,
    source: "Open Food Facts (ODbL), date introduse de voluntari",
    updated: product.last_modified_t ? new Date(product.last_modified_t * 1000).toISOString().slice(0, 10) : undefined,
    novaEstimate,
    alerts,
  };
  const judgement = judge(product);
  // „Mai bune de pe același raft” vin doar din datele echipei: căutarea Open Food Facts v2 cere acum cont.
  return reply(judgement ? { status: "found", ...summary, ...judgement, better: [] } : { status: "no_data", ...summary, ...NO_DATA });
}
