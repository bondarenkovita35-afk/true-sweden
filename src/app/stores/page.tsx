"use client";

import Link from "next/link";
import { SHOPS } from "../../data/shops";

export default function StoresPage() {
  const groups = SHOPS.reduce<Record<string, typeof SHOPS>>((acc, s) => {
    (acc[s.category] ||= []).push(s);
    return acc;
  }, {});

  const categories = Object.keys(groups);

  function openShop(url: string) {
    // ✅ принудительно в новую вкладку/окно
    // noreferrer + noopener для безопасности
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="ts-page ts-stores">
      <div className="ts-shell">
        <div className="ts-card ts-section">
          <h1 className="ts-h1">Магазини</h1>

          <p className="ts-lead">
            Важливо: щоб <b>кошик і форма не зникали</b>, відкривайте магазини тільки кнопкою{" "}
            <b>«Відкрити ↗»</b> — вона відкриє сайт <b>в новій вкладці</b>, а наше замовлення залишиться відкритим.
          </p>

          <div className="ts-btnRow" style={{ marginTop: 12 }}>
            <Link className="ts-btn ts-btnPrimary" href="/order">
              ← Повернутися до замовлення
            </Link>
          </div>
        </div>

        <div className="ts-heroPhoto">
          <div className="ts-photoCard">
            <img src="/images/stores/stores-hero.jpg" alt="Stores hero" />
            <div className="ts-photoLabel">Stores</div>
          </div>
        </div>

        <div className="ts-divider" />

	        {/* Premium brand icons (gold accent) */}
	        <div className="ts-card ts-section" style={{ marginBottom: 18 }}>
	          <h2 className="ts-h2 ts-luxHeading" style={{ marginBottom: 12 }}>
	            Преміум бренди
	          </h2>
	          <div className="ts-brandStrip">
	            {[
	              "ACNE STUDIOS",
	              "TOTÊME",
	              "FILIPPA K",
	              "ARKET",
	              "COS",
	              "& OTHER STORIES",
	              "BY MALENE BIRGER",
	              "RODEBJER",
	              "GANNI",
	              "BOSS",
	            ].map((name) => (
	              <div key={name} className="ts-brandChipGold" title={name}>
	                <span className="ts-brandIcon" aria-hidden>✦</span>
	                <span>{name}</span>
	              </div>
	            ))}
	          </div>
	        </div>

	        {categories.map((cat) => (
          <div key={cat} className="ts-card ts-section" style={{ marginBottom: 18 }}>
	            <h2 className="ts-h2 ts-luxHeading" style={{ marginBottom: 12 }}>
              {cat}
            </h2>

            <div
              className="ts-storeGrid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 12,
              }}
            >
              {groups[cat].map((shop) => (
                <div
                  key={shop.url}
                  className="ts-card"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: 14,
                  }}
                >
	                  <span style={{ fontWeight: 800, letterSpacing: ".02em" }}>{shop.name}</span>

	                  <button
                    type="button"
	                    className="ts-btn ts-btnGhost ts-storeOpenBtn"
                    onClick={() => openShop(shop.url)}
                    style={{ padding: "10px 14px", minHeight: 40 }}
                    title="Відкрити у новій вкладці"
                  >
                    Відкрити ↗
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="ts-card ts-section" style={{ marginTop: 10 }}>
          <div className="ts-muted" style={{ lineHeight: 1.7 }}>
            ✅ Як працювати швидко:
            <br />1) Натисни «Відкрити ↗» (магазин відкриється в новій вкладці)
            <br />2) Скопіюй посилання на товар
            <br />3) Повернись у вкладку True Sweden → додай у кошик
          </div>
        </div>
      </div>
    </div>
  );
}
