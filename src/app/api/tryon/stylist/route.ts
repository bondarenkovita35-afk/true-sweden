import { requireUser } from "@/lib/guards";
import { ok, fail } from "@/lib/api/http";
import { withErrorHandler } from "@/lib/api/withErrorHandler";
import { resolveGarmentImage } from "@/lib/tryon/resolveGarmentImage";

// GET /api/tryon/stylist?garmentUrl=...
// Returns simple styling suggestions for MVP (rule-based, no external LLM).
export const GET = withErrorHandler(async (req: Request) => {
  // Stylist tips are safe to expose for MVP, so auth is optional.
  try {
    await requireUser();
  } catch {
    // allow guests
  }

  const url = new URL(req.url);
  const garmentUrl = String(url.searchParams.get("garmentUrl") || "").trim();
  if (!garmentUrl) return fail("garment_url_required", 400);

  // Try to resolve an image (also validates URL / reachability).
  try {
    const resolved = await resolveGarmentImage(garmentUrl);
    const tips = buildTips({ garmentUrl, garmentImage: resolved.garmentImage });
    return ok({ garmentImage: resolved.garmentImage, tips });
  } catch {
    // Zara/H&M often block parsing; don't fail the whole flow.
    const tips = buildTips({ garmentUrl, garmentImage: "" });
    return ok({
      garmentImage: null,
      tips,
      warnings: [
        "Не удалось автоматически найти фото одежды по ссылке (Zara/H&M часто блокируют парсинг).",
        "Решение: вставьте прямую ссылку на картинку (.jpg/.png) или загрузите фото одежды вручную (Upload).",
      ],
    });
  }
});

function buildTips(opts: { garmentUrl: string; garmentImage: string }) {
  const u = opts.garmentUrl.toLowerCase();

  const isCoat = /coat|jacka|jacket|regnjacka|parka|rain|wrap/.test(u);
  const isDress = /dress|klanning|klänning|nattlinne|gown/.test(u);
  const isShoes = /shoe|sko|boot|sneaker/.test(u);

  const tips: string[] = [];

  tips.push("Порада стиліста: зробіть фото в повний зріст (без дзеркального блику), щоб AI краще підігнав силует.");
  tips.push("Фон краще однотонний (стіна), а освітлення — денне або рівне, без жорстких тіней.");

  if (isCoat) {
    tips.push("Для пальта/куртки: найкраще виглядає, якщо на фото ви в облягаючому одязі (топ/джинси) — AI точніше відтворює верхній шар.");
    tips.push("Силует wrap/пояс: зверніть увагу на лінію талії — спробуйте 2 варіанти зав’язки (вище/нижче), і порівняйте.");
    tips.push("Комбінації: беж/хакі/сірий + білий базовий топ + прямі джинси або чорні штани.");
  } else if (isDress) {
    tips.push("Для сукні: зробіть фото спереду і під невеликим кутом (15–20°) — так краще видно посадку по фігурі.");
    tips.push("Якщо сукня світла — краще темніший фон, щоб контури не ‘зливалися’.");
  } else if (isShoes) {
    tips.push("Для взуття: AI try-on по взуттю часто менш точний. Краще використовувати ‘style match’ — підбір образів під модель.");
  } else {
    tips.push("Якщо результат виглядає неприродно — спробуйте інше фото (інший ракурс/світло). Це найчастіше вирішує проблему.");
  }

  tips.push("Хочете точніше? Додайте в замовлення: зріст, приблизну вагу, розмір одягу (EU) — ми допоможемо підібрати посадку.");
  return tips;
}
