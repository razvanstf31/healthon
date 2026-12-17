const MAX_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

function reply(status: number, message: string) {
  return Response.json({ status: status === 501 ? "neconectat" : "invalid", message }, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Locul unde se prinde modelul care citește lista de ingrediente din poză (docs/ML.md §6).
 * Acum doar validează poza și răspunde 501. Poza nu e salvată și nu e trimisă nicăieri.
 */
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BYTES + 64 * 1024) return reply(413, "Poza e prea mare (maximum 10 MB).");

  let photo: FormDataEntryValue | null;
  try {
    photo = (await request.formData()).get("poza");
  } catch {
    return reply(400, "Nu am primit o poză.");
  }
  if (!(photo instanceof File) || photo.size === 0) return reply(400, "Nu am primit o poză.");
  if (!IMAGE_TYPES.has(photo.type)) return reply(415, "Trimite o fotografie (JPEG, PNG, WebP sau HEIC).");
  if (photo.size > MAX_BYTES) return reply(413, "Poza e prea mare (maximum 10 MB).");

  return reply(501, "Citirea automată a etichetei nu e conectată încă.");
}
