// src/lib/calc.ts
// Все суммы в SEK

// Сервис:
// базово 200 kr
// +100 kr за каждый начатый 1000 kr после 1500 до 5000
// +50 kr за каждый начатый 1000 kr после 5000
export function calcService(goodsSek: number): number {
  if (goodsSek <= 0) return 0;

  let service = 200;

  if (goodsSek <= 1500) return service;

  // часть 1500..5000
  const upper1 = Math.min(goodsSek, 5000);
  const extra1 = upper1 - 1500;
  if (extra1 > 0) {
    const steps1 = Math.ceil(extra1 / 1000);
    service += steps1 * 100;
  }

  // часть >5000
  if (goodsSek > 5000) {
    const extra2 = goodsSek - 5000;
    const steps2 = Math.ceil(extra2 / 1000);
    service += steps2 * 50;
  }

  return service;
}

// Доставка:
// 200 kr до 10 кг (включительно)
// после 10 кг — 20 kr за каждый НАЧАТЫЙ кг (округление вверх)
export function calcShipping(weightKg: number): number {
  if (weightKg <= 0) return 0;

  if (weightKg <= 10) return 200;

  const extraKg = weightKg - 10;
  return 200 + Math.ceil(extraKg) * 20;
}

// Мито:
// до 1500 kr — 0
// после — процент от стоимости ТОВАРОВ (goodsSek)
export function calcCustoms(goodsSek: number, customsRate: number): number {
  if (goodsSek <= 1500) return 0;

  const rate = Number.isFinite(customsRate) ? customsRate : 0;
  return Math.round(goodsSek * rate);
}
