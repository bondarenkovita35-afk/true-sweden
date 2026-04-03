/**
 * Attempts to resolve a garment image URL from a product URL.
 * Strategy (cheap + no deps):
 * - fetch HTML
 * - prefer og:image
 * - fallback: first <img ... src=...> that looks like a product image
 */
export async function resolveGarmentImage(input: string): Promise<{ garmentSource: string; garmentImage: string }> {
  const garmentSource = input.trim();
  if (!garmentSource) throw new Error("garment_url_required");

  // If it's already an image URL, just use it.
  if (/\.(png|jpe?g|webp)(\?|#|$)/i.test(garmentSource)) {
    return { garmentSource, garmentImage: garmentSource };
  }

  let url: URL;
  try {
    url = new URL(garmentSource);
  } catch {
    throw new Error("garment_url_invalid");
  }

  const res = await fetch(url.toString(), {
    // Some shops block unknown UA
    headers: {
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml",
    },
    cache: "no-store",
  }).catch(() => null);

  if (!res || !res.ok) throw new Error("garment_fetch_failed");
  const html = await res.text();

  const og = matchMeta(html, /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["'][^>]*>/i);
  if (og) return { garmentSource, garmentImage: absolutize(url, og) };

  const tw = matchMeta(html, /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["'][^>]*>/i);
  if (tw) return { garmentSource, garmentImage: absolutize(url, tw) };

  // Naive fallback: find first img src
  const img = matchMeta(html, /<img[^>]+src=["']([^"']+)["'][^>]*>/i);
  if (img) return { garmentSource, garmentImage: absolutize(url, img) };

  throw new Error("garment_image_not_found");
}

function matchMeta(html: string, re: RegExp): string | null {
  const m = html.match(re);
  return m?.[1] ? decodeHtml(m[1]) : null;
}

function decodeHtml(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function absolutize(base: URL, maybeRelative: string) {
  try {
    return new URL(maybeRelative, base).toString();
  } catch {
    return maybeRelative;
  }
}
