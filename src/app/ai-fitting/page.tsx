"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

type ApiError = { error?: string; message?: string };

type Pack = {
  id: "S10" | "S30";
  title: string;
  subtitle: string;
  price: string;
  credits: number;
  badge?: string;
};

const PACKS: Pack[] = [
  { id: "S10", title: "Старт", subtitle: "1 річ", price: "$5", credits: 10, badge: "Найпопулярніший" },
  { id: "S30", title: "Вигідно", subtitle: "1 річ", price: "$10", credits: 30, badge: "Максимум примірок" },
];

const ATELIER_STAGES = [
  "Підготовка ательє",
  "Аналіз силуету",
  "Підбір посадки",
  "Текстура тканини",
  "Світло та деталі",
  "Фінальний штрих",
];

function cn(...xs: Array<string | false | null | undefined>) {
  return xs.filter(Boolean).join(" ");
}

function drawContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;

  const r = Math.min(w / iw, h / ih);
  const nw = iw * r;
  const nh = ih * r;
  const nx = x + (w - nw) / 2;
  const ny = y + (h - nh) / 2;

  ctx.drawImage(img, nx, ny, nw, nh);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

/**
 * Skapar ett lokalt collage för "look"-läge.
 * Detta skickas som EN bild till API:t.
 */
async function makeLookCollage(opts: {
  top?: File | null;
  bottom?: File | null;
  shoes?: File | null;
}): Promise<File> {
  const items = [opts.top, opts.bottom, opts.shoes].filter(Boolean) as File[];
  if (items.length === 0) throw new Error("no_items");

  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no_canvas");

  // Enkel bakgrund
  ctx.fillStyle = "#f7f2ec";
  ctx.fillRect(0, 0, size, size);

  // Mjuk ram
  ctx.save();
  ctx.strokeStyle = "rgba(47,42,38,0.10)";
  ctx.lineWidth = 2;
  roundRect(ctx, 18, 18, size - 36, size - 36, 26);
  ctx.stroke();
  ctx.restore();

  const pad = 64;
  const gap = 22;

  const topBox = { x: pad, y: pad, w: size - pad * 2, h: 420 };
  const bottomBox = { x: pad, y: topBox.y + topBox.h + gap, w: size - pad * 2, h: 340 };
  const shoesBox = { x: pad, y: bottomBox.y + bottomBox.h + gap, w: size - pad * 2, h: 150 };

  // Diskreta områden
  ctx.save();
  ctx.fillStyle = "rgba(47,42,38,0.03)";
  roundRect(ctx, topBox.x, topBox.y, topBox.w, topBox.h, 22);
  ctx.fill();
  roundRect(ctx, bottomBox.x, bottomBox.y, bottomBox.w, bottomBox.h, 22);
  ctx.fill();
  roundRect(ctx, shoesBox.x, shoesBox.y, shoesBox.w, shoesBox.h, 22);
  ctx.fill();
  ctx.restore();

  const urls: string[] = [];

  try {
    const parts: Array<[File | null | undefined, { x: number; y: number; w: number; h: number }]> = [
      [opts.top, topBox],
      [opts.bottom, bottomBox],
      [opts.shoes, shoesBox],
    ];

    for (const [f, box] of parts) {
      if (!f) continue;

      const url = URL.createObjectURL(f);
      urls.push(url);

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image();
        im.decoding = "async";
        im.src = url;
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error("image_load_failed"));
      });

      drawContain(ctx, img, box.x + 10, box.y + 10, box.w - 20, box.h - 20);
    }
  } finally {
    urls.forEach((u) => URL.revokeObjectURL(u));
  }

  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob_failed"))), "image/jpeg", 0.92);
  });

  return new File([blob], `look-${Date.now()}.jpg`, { type: "image/jpeg" });
}

function ImageDrop({
  label,
  hint,
  value,
  onChange,
  required,
}: {
  label: string;
  hint: string;
  value: File | null;
  onChange: (f: File | null) => void;
  required?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [drag, setDrag] = useState(false);

  const previewUrl = useMemo(() => {
    if (!value) return null;
    return URL.createObjectURL(value);
  }, [value]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function pick() {
    inputRef.current?.click();
  }

  async function handlePaste(e: React.ClipboardEvent) {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((it) => it.type.startsWith("image/"));
    if (!imgItem) return;

    const file = imgItem.getAsFile();
    if (file) onChange(file);
  }

  async function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onChange(f);
  }

  return (
    <div className="ts-field">
      <div
        className="ts-label"
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <span>
          {label} {required ? <span style={{ color: "rgba(176,140,92,.92)" }}>*</span> : null}
        </span>
        {value ? <span style={{ color: "rgba(47,42,38,.62)" }}>{formatBytes(value.size)}</span> : null}
      </div>

      <div
        className="ts-card"
        onPaste={handlePaste}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={handleDrop}
        style={{
          padding: 14,
          cursor: "pointer",
          borderStyle: drag ? "dashed" : "solid",
          borderColor: drag ? "rgba(176,140,92,.55)" : undefined,
          boxShadow: drag ? "0 26px 70px rgba(40,32,24,.18)" : undefined,
          minWidth: 0,
          overflow: "hidden",
        }}
        onClick={pick}
        role="button"
        tabIndex={0}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          style={{ display: "none" }}
          onChange={(e) => onChange(e.target.files?.[0] || null)}
        />

        <div className="uploadInner" style={{ display: "grid", gap: 12, alignItems: "center", minWidth: 0 }}>
          <div
            style={{
              width: 90,
              height: 90,
              borderRadius: 18,
              overflow: "hidden",
              border: "1px solid rgba(47,42,38,.10)",
              background: "linear-gradient(180deg, rgba(245,236,226,.70), rgba(239,227,214,.36))",
              boxShadow: "0 10px 26px rgba(23,18,14,.10)",
              flexShrink: 0,
            }}
          >
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt={label} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "grid",
                  placeItems: "center",
                  color: "rgba(47,42,38,.55)",
                  fontWeight: 800,
                  letterSpacing: ".08em",
                  textTransform: "uppercase",
                  fontSize: 12,
                }}
              >
                фото
              </div>
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, letterSpacing: ".02em", wordBreak: "break-word" }}>
              {value ? "Готово ✅" : "Натисни, перетягни або Ctrl+V"}
            </div>

            <div
              style={{
                marginTop: 6,
                color: "rgba(47,42,38,.70)",
                lineHeight: 1.55,
                fontSize: 13,
                wordBreak: "break-word",
              }}
            >
              {hint}
            </div>

            <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                className="ts-btn ts-btnGhost"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  pick();
                }}
              >
                Завантажити
              </button>

              {value ? (
                <button
                  className="ts-btn ts-btnGhost"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange(null);
                  }}
                >
                  Очистити
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AiFittingPage() {
  const [mode, setMode] = useState<"single" | "look">("single");

  // Foto av användaren
  const [userPhoto, setUserPhoto] = useState<File | null>(null);
  const [userPhotoPreviewUrl, setUserPhotoPreviewUrl] = useState<string | null>(null);

  // Single item
  const [garmentSingle, setGarmentSingle] = useState<File | null>(null);

  // Look-läge
  const [top, setTop] = useState<File | null>(null);
  const [bottom, setBottom] = useState<File | null>(null);
  const [shoes, setShoes] = useState<File | null>(null);
  const [lookPreviewUrl, setLookPreviewUrl] = useState<string | null>(null);

  const [consent, setConsent] = useState(true);
  const [credits, setCredits] = useState<number | null>(null);
  const [creditsErr, setCreditsErr] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ id: string; resultImage: string | null; createdAt?: string }>>([]);

  // Stylist
  const [stylistUrl, setStylistUrl] = useState<string>("");
  const [stylistTips, setStylistTips] = useState<string[]>([]);
  const [stylistWarn, setStylistWarn] = useState<string[]>([]);
  const [stylistLoading, setStylistLoading] = useState(false);

  useEffect(() => {
    let t: ReturnType<typeof setInterval> | undefined;

    if (loading) {
      t = setInterval(() => {
        setStageIdx((i) => (i + 1) % ATELIER_STAGES.length);
      }, 1100);
    }

    return () => {
      if (t) clearInterval(t);
    };
  }, [loading]);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/tryon/credits");

        if (!r.ok) {
          setCredits(null);
          setCreditsErr("Увійдіть, щоб бачити кредити");
          return;
        }

        const d = await r.json();
        setCredits(Number(d?.credits ?? 0));
        setCreditsErr(null);
      } catch {
        setCredits(null);
        setCreditsErr("Не вдалося завантажити кредити");
      }
    })();
  }, []);

  async function loadHistory() {
    try {
      const r = await fetch("/api/tryon/history");
      if (!r.ok) return;

      const d = await r.json();
      const items = Array.isArray(d?.items) ? d.items : [];
      setHistory(items);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    void loadHistory();
  }, []);

  useEffect(() => {
    if (!userPhoto) {
      setUserPhotoPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    const url = URL.createObjectURL(userPhoto);

    setUserPhotoPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [userPhoto]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (mode !== "look") {
        setLookPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        return;
      }

      if (!top || !bottom || !shoes) {
        setLookPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        return;
      }

      try {
        const collageFile = await makeLookCollage({ top, bottom, shoes });
        if (cancelled) return;

        const url = URL.createObjectURL(collageFile);

        setLookPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      } catch {
        setLookPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [mode, top, bottom, shoes]);

  async function buyPack(pack: Pack["id"]) {
    window.location.href = `/payment?product=ai-fitting&pack=${pack}`;
  }

  async function runStylist() {
    setStylistLoading(true);
    setStylistTips([]);
    setStylistWarn([]);

    try {
      const q = encodeURIComponent(stylistUrl.trim());
      const r = await fetch(`/api/tryon/stylist?garmentUrl=${q}`);
      const d = await r.json();

      if (!r.ok) throw new Error((d as ApiError)?.message || "Помилка стиліста");

      setStylistTips(Array.isArray(d?.tips) ? d.tips : []);
      setStylistWarn(Array.isArray(d?.warnings) ? d.warnings : []);
    } catch (e: any) {
      setStylistWarn([String(e?.message || "Не вдалося отримати поради")]);
    } finally {
      setStylistLoading(false);
    }
  }

  async function handleTryOn() {
    setError(null);
    setResultImageUrl(null);
    setJobId(null);
    setJobStatus(null);

    if (!consent) {
      setError("Потрібна згода (GDPR) перед генерацією.");
      return;
    }

    if (!userPhoto) {
      setError("Додайте своє фото (повний зріст — найкраще).");
      return;
    }

    let garmentFile: File | null = null;

    if (mode === "single") {
      if (!garmentSingle) {
        setError("Додайте фото одягу.");
        return;
      }
      garmentFile = garmentSingle;
    } else {
      if (!top || !bottom || !shoes) {
        setError("Для режиму «Лук» потрібні 3 фото: верх + низ + взуття.");
        return;
      }
      garmentFile = await makeLookCollage({ top, bottom, shoes });
    }

    setLoading(true);
    setStageIdx(0);

    const fd = new FormData();
    fd.append("consent", "1");
    fd.append("photo", userPhoto);
    fd.append("garmentPhoto", garmentFile);

    try {
      const res = await fetch("/api/tryon/start", { method: "POST", body: fd });
      const data = await res.json();

      if (!res.ok) throw new Error((data as ApiError)?.message || "Спроба не вдалася");

      const id = String(data?.jobId || "");
      if (!id) throw new Error("Не отримали jobId");

      setJobId(id);
      setJobStatus(String(data?.status || "processing"));

      const startedAt = Date.now();
      const maxMs = 180000;
      const intervalMs = 2000;

      while (true) {
        if (Date.now() - startedAt > maxMs) {
          throw new Error("Занадто довго. Спробуйте ще раз через хвилину.");
        }

        await new Promise((r) => setTimeout(r, intervalMs));

        const jr = await fetch(`/api/tryon/job/${id}`);
        const jd = await jr.json();

        if (!jr.ok) throw new Error((jd as ApiError)?.message || "Не вдалося перевірити статус");

        const status = String(jd?.status || "");
        setJobStatus(status);

        if (status === "completed") {
          const url = String(jd?.resultImageUrl || "");
          if (!url) throw new Error("Готово, але без картинки");

          setResultImageUrl(url);

          try {
            const r = await fetch("/api/tryon/credits");
            if (r.ok) {
              const d = await r.json();
              setCredits(Number(d?.credits ?? 0));
              setCreditsErr(null);
            }
          } catch {
            // ignore
          }

          void loadHistory();
          break;
        }

        if (status === "failed") {
          throw new Error(String(jd?.error || "Спроба не вдалася"));
        }
      }
    } catch (e: any) {
      setError(String(e?.message || "Щось пішло не так"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cn("ts-page", "ts-stores", "aiFittingPage")}>
      <div className="ts-container">
        <div className="ts-shell" style={{ minWidth: 0, overflowX: "hidden" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "baseline",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <h1 className="ts-h2" style={{ wordBreak: "break-word" }}>
                AI-Примірочна (Premium)
              </h1>
              <div className="ts-lead">1 запит = 1 примірка.</div>
            </div>

            <div style={{ textAlign: "right", minWidth: 0 }}>
              <div className="ts-luxHeading" style={{ fontSize: 12 }}>
                Ваші кредити
              </div>
              <div style={{ fontWeight: 900, fontSize: 22, letterSpacing: ".02em" }}>
                {credits ?? "—"}
              </div>
              {creditsErr ? (
                <div style={{ fontSize: 12, color: "rgba(47,42,38,.62)" }}>{creditsErr}</div>
              ) : null}
            </div>
          </div>

          <div className="ts-divider" />

          <div className="ts-luxHeading" style={{ fontSize: 12 }}>
            Пакети
          </div>

          <div className="packGrid" style={{ display: "grid", gap: 12, marginTop: 12 }}>
            {PACKS.map((p) => (
              <div key={p.id} className="ts-card" style={{ padding: 16, minWidth: 0 }}>
                {p.badge ? (
                  <div
                    style={{
                      display: "inline-flex",
                      marginBottom: 12,
                      padding: "6px 10px",
                      borderRadius: 999,
                      border: "1px solid rgba(197,165,98,.35)",
                      background: "linear-gradient(180deg, rgba(245,236,226,.62), rgba(239,227,214,.32))",
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: ".06em",
                      textTransform: "uppercase",
                      color: "rgba(96,71,34,.92)",
                      lineHeight: 1.2,
                    }}
                  >
                    {p.badge}
                  </div>
                ) : null}

                <div className="ts-luxHeading" style={{ fontSize: 13 }}>
                  {p.title}
                </div>

                <div style={{ marginTop: 8, fontSize: 30, fontWeight: 900 }}>{p.price}</div>

                <div style={{ color: "rgba(47,42,38,.70)", marginTop: 6 }}>
                  {p.credits} примірок • {p.subtitle}
                </div>

                <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button className="ts-btn ts-btnGold" type="button" onClick={() => buyPack(p.id)}>
                    Купити
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 10, fontSize: 12, color: "rgba(47,42,38,.62)" }}>
            Оплата карткою • примірки додаються одразу після оплати.
          </div>

          <div className="ts-divider" />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button
                type="button"
                className={cn("ts-btn", mode === "single" ? "ts-btnPrimary" : "ts-btnGhost")}
                onClick={() => setMode("single")}
              >
                1 річ
              </button>

              <button
                type="button"
                className={cn("ts-btn", mode === "look" ? "ts-btnPrimary" : "ts-btnGhost")}
                onClick={() => setMode("look")}
              >
                Лук
              </button>
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                fontSize: 13,
                color: "rgba(47,42,38,.78)",
                minWidth: 0,
              }}
            >
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>Я даю згоду на обробку фото для AI-генерації (GDPR)</span>
            </label>
          </div>

          <div className="formGrid" style={{ marginTop: 14, display: "grid", gap: 12 }}>
            <div className="ts-card" style={{ padding: 18, minWidth: 0 }}>
              <div className="ts-luxHeading" style={{ fontSize: 12 }}>
                Ваше фото
              </div>

              <div style={{ marginTop: 12 }}>
                <ImageDrop
                  label="Фото людини"
                  required
                  hint="Найкраще: повний зріст, рівне світло, без дзеркального блиску."
                  value={userPhoto}
                  onChange={setUserPhoto}
                />
              </div>
            </div>

            <div className="ts-card" style={{ padding: 18, minWidth: 0 }}>
              <div className="ts-luxHeading" style={{ fontSize: 12 }}>
                Одяг
              </div>

              <div style={{ marginTop: 12 }}>
                {mode === "single" ? (
                  <ImageDrop
                    label="Фото одягу"
                    required
                    hint="Краще без манекена. Якщо є манекен — обріжте його, залиште тільки річ."
                    value={garmentSingle}
                    onChange={setGarmentSingle}
                  />
                ) : (
                  <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
                    <ImageDrop
                      label="Верх"
                      required
                      hint="Куртка / светр / сорочка. Краще без манекена."
                      value={top}
                      onChange={setTop}
                    />

                    <ImageDrop
                      label="Низ"
                      required
                      hint="Штани / спідниця / джинси."
                      value={bottom}
                      onChange={setBottom}
                    />

                    <ImageDrop
                      label="Взуття"
                      required
                      hint="Кросівки / туфлі / чоботи."
                      value={shoes}
                      onChange={setShoes}
                    />

                    <div className="ts-card" style={{ padding: 12, borderStyle: "dashed", minWidth: 0 }}>
                      <div style={{ fontWeight: 900 }}>Попередній перегляд колажу (локально)</div>

                      <div style={{ marginTop: 8, color: "rgba(47,42,38,.70)", fontSize: 13 }}>
                        Це 1 файл, який ми відправимо як «одяг» → <b>1 запит</b>.
                      </div>

                      {lookPreviewUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={lookPreviewUrl}
                          alt="Look collage"
                          style={{
                            marginTop: 10,
                            width: "100%",
                            height: "auto",
                            borderRadius: 18,
                            border: "1px solid rgba(47,42,38,.10)",
                            display: "block",
                          }}
                        />
                      ) : (
                        <div style={{ marginTop: 10, fontSize: 12, color: "rgba(47,42,38,.62)" }}>
                          Додайте всі 3 фото, щоб зʼявився колаж.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 14,
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <button className="ts-btn ts-btnPrimary" type="button" onClick={handleTryOn} disabled={loading}>
              {loading ? "Генерація..." : "Згенерувати"}
            </button>

            <div style={{ fontSize: 13, color: "rgba(47,42,38,.72)", flex: "1 1 260px" }}>
              Порада: якщо результат «дивний» — змініть фото (кут/світло). Це дає найбільший приріст якості без доплат.
            </div>
          </div>

          {jobId ? (
            <div style={{ marginTop: 8, fontSize: 12, color: "rgba(47,42,38,.62)" }}>
              Job: <b>{jobStatus || "..."}</b>
            </div>
          ) : null}

          {loading ? (
            <div className="ts-card" style={{ marginTop: 14, padding: 16, minWidth: 0 }}>
              <div className="ts-luxHeading" style={{ fontSize: 12 }}>
                Віртуальне ательє
              </div>

              <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                {ATELIER_STAGES.map((s, i) => (
                  <div
                    key={s}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      padding: "10px 12px",
                      borderRadius: 16,
                      border: "1px solid rgba(47,42,38,.10)",
                      background: i === stageIdx ? "rgba(197,165,98,.22)" : "rgba(245,236,226,.36)",
                      boxShadow: i === stageIdx ? "0 18px 48px rgba(40,32,24,.16)" : "none",
                    }}
                  >
                    <span style={{ fontWeight: 800, minWidth: 0, wordBreak: "break-word" }}>{s}</span>
                    <span style={{ fontSize: 12, color: "rgba(47,42,38,.62)", flexShrink: 0 }}>
                      {i === stageIdx ? "в процесі" : ""}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link className="ts-btn" href="/stores">
                  Обрати товар у магазинах
                </Link>
                <Link className="ts-btn ts-btnGhost" href="/account">
                  Перейти до замовлень
                </Link>
              </div>
            </div>
          ) : null}

          {error ? (
            <div
              className="ts-card"
              style={{
                marginTop: 14,
                padding: 14,
                borderColor: "rgba(180,60,40,.28)",
                minWidth: 0,
              }}
            >
              <div style={{ fontWeight: 900, color: "rgba(120,30,20,.92)" }}>Помилка</div>
              <div style={{ marginTop: 6, color: "rgba(120,30,20,.86)", lineHeight: 1.6 }}>{error}</div>
            </div>
          ) : null}

          {resultImageUrl || userPhotoPreviewUrl ? (
            <div className="ts-card" style={{ marginTop: 14, padding: 18, minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  alignItems: "baseline",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div className="ts-luxHeading" style={{ fontSize: 12 }}>
                    Результат
                  </div>
                  <div style={{ marginTop: 6, color: "rgba(47,42,38,.70)" }}>
                    Порівняння: <b>Результат</b> (зліва) та <b>Ваше фото</b> (справа).
                  </div>
                </div>
              </div>

              <div className="compareGrid" style={{ marginTop: 14, display: "grid", gap: 12 }}>
                <div
                  className="ts-card"
                  style={{
                    padding: 12,
                    background: "linear-gradient(180deg, rgba(244,234,223,.72), rgba(235,222,206,.42))",
                    minHeight: 420,
                    display: "grid",
                    alignItems: "center",
                    minWidth: 0,
                    overflow: "hidden",
                  }}
                >
                  {resultImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resultImageUrl}
                      alt="AI try-on result"
                      style={{
                        width: "100%",
                        height: "auto",
                        maxHeight: "78vh",
                        objectFit: "contain",
                        borderRadius: 18,
                        border: "1px solid rgba(47,42,38,.10)",
                        boxShadow: "0 26px 70px rgba(40,32,24,.18)",
                        display: "block",
                      }}
                    />
                  ) : (
                    <div style={{ textAlign: "center", color: "rgba(47,42,38,.62)", fontWeight: 800 }}>
                      Результат зʼявиться тут
                    </div>
                  )}
                </div>

                <div
                  className="ts-card"
                  style={{
                    padding: 12,
                    background: "linear-gradient(180deg, rgba(245,236,226,.56), rgba(239,227,214,.28))",
                    minHeight: 420,
                    display: "grid",
                    alignItems: "center",
                    minWidth: 0,
                    overflow: "hidden",
                  }}
                >
                  {userPhotoPreviewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={userPhotoPreviewUrl}
                      alt="Your photo"
                      style={{
                        width: "100%",
                        height: "auto",
                        maxHeight: "78vh",
                        objectFit: "contain",
                        borderRadius: 18,
                        border: "1px solid rgba(47,42,38,.10)",
                        boxShadow: "0 22px 60px rgba(40,32,24,.14)",
                        display: "block",
                      }}
                    />
                  ) : (
                    <div style={{ textAlign: "center", color: "rgba(47,42,38,.62)", fontWeight: 800 }}>
                      Додайте ваше фото
                    </div>
                  )}
                </div>
              </div>

              <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link className="ts-btn" href="/stores">
                  Обрати товар у магазинах
                </Link>
                <Link className="ts-btn ts-btnGhost" href="/account">
                  Перейти до замовлень
                </Link>
              </div>
            </div>
          ) : null}

          <div className="ts-divider" />

          <div className="ts-luxHeading" style={{ fontSize: 12 }}>
            Стиліст (безкоштовно)
          </div>

          <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "1fr", gap: 12 }}>
            <div className="ts-card" style={{ padding: 18, minWidth: 0 }}>
              <div style={{ fontWeight: 900, fontSize: 16 }}>Поради, як зробити результат краще</div>

              <div style={{ marginTop: 6, color: "rgba(47,42,38,.70)", lineHeight: 1.6 }}>
                Вставте посилання на товар (сторінка або пряма картинка) — і ми дамо короткі рекомендації.
              </div>

              <div className="stylistGrid" style={{ marginTop: 12, display: "grid", gap: 10 }}>
                <input
                  className="ts-input"
                  placeholder="Посилання на товар (наприклад, GANT/Zara/H&M)"
                  value={stylistUrl}
                  onChange={(e) => setStylistUrl(e.target.value)}
                  style={{ minWidth: 0 }}
                />

                <button
                  className="ts-btn ts-btnGhost"
                  type="button"
                  onClick={runStylist}
                  disabled={stylistLoading || !stylistUrl.trim()}
                >
                  {stylistLoading ? "..." : "Порада"}
                </button>
              </div>

              {stylistWarn.length ? (
                <div style={{ marginTop: 12, color: "rgba(120,30,20,.86)", fontSize: 13, lineHeight: 1.6 }}>
                  {stylistWarn.map((w, i) => (
                    <div key={i}>⚠️ {w}</div>
                  ))}
                </div>
              ) : null}

              {stylistTips.length ? (
                <ul
                  style={{
                    marginTop: 12,
                    paddingLeft: 18,
                    color: "rgba(47,42,38,.78)",
                    lineHeight: 1.8,
                    fontSize: 13,
                  }}
                >
                  {stylistTips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>

          <div className="historyGrid" style={{ marginTop: 12, display: "grid", gap: 10 }}>
            {history.slice(0, 8).map((h) => (
              <button
                key={h.id}
                type="button"
                className="ts-card"
                style={{ padding: 8, cursor: h.resultImage ? "pointer" : "default", minWidth: 0 }}
                onClick={() => h.resultImage && setResultImageUrl(h.resultImage)}
              >
                <div
                  style={{
                    width: "100%",
                    aspectRatio: "1 / 1",
                    borderRadius: 18,
                    overflow: "hidden",
                    border: "1px solid rgba(47,42,38,.10)",
                  }}
                >
                  {h.resultImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={h.resultImage}
                      alt="result"
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        display: "grid",
                        placeItems: "center",
                        color: "rgba(47,42,38,.55)",
                        fontSize: 12,
                      }}
                    >
                      —
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>

          <style jsx>{`
            .aiFittingPage {
              overflow-x: hidden;
            }

            .packGrid {
              grid-template-columns: repeat(2, minmax(0, 1fr));
            }

            .formGrid {
              grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
            }

            .uploadInner {
              grid-template-columns: 90px minmax(0, 1fr);
            }

            .compareGrid {
              grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
            }

            .stylistGrid {
              grid-template-columns: minmax(0, 1fr) auto;
            }

            .historyGrid {
              grid-template-columns: repeat(4, minmax(0, 1fr));
            }

            @media (max-width: 980px) {
              .formGrid,
              .compareGrid {
                grid-template-columns: 1fr;
              }
            }

            @media (max-width: 860px) {
              .packGrid {
                grid-template-columns: 1fr;
              }

              .historyGrid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
              }
            }

            @media (max-width: 640px) {
              .uploadInner {
                grid-template-columns: 1fr;
              }

              .stylistGrid {
                grid-template-columns: 1fr;
              }

              .historyGrid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
              }
            }

            @media (max-width: 560px) {
              .ts-h2 {
                font-size: clamp(36px, 9vw, 56px) !important;
                line-height: 0.95 !important;
                word-break: break-word;
              }
            }

            @media (max-width: 480px) {
              .historyGrid {
                grid-template-columns: 1fr;
              }
            }
          `}</style>
        </div>
      </div>
    </div>
  );
}