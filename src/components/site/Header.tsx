"use client";

import Link from "next/link";
import { clearAllOrderStorage } from "@/lib/orderStorage";
import { useEffect, useMemo, useRef, useState } from "react";
import Container from "../../components/site/Container";

type MeResponse = {
  user: null | {
    id: string;
    email: string;
    role: "USER" | "ADMIN";
    firstName: string;
    lastName: string;
  };
};

const NAV = [
  { label: "Головна", href: "/" },
  { label: "Про сервіс", href: "/about" },
  { label: "Магазини", href: "/stores" },
  { label: "Як це працює", href: "/how-it-works" },
];

export default function Header() {
  const [burgerOpen, setBurgerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [me, setMe] = useState<MeResponse["user"]>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const closeTimer = useRef<number | null>(null);

  // Load session user
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = (await res.json()) as MeResponse;
        if (!cancelled) setMe(data.user ?? null);
      } catch {
        if (!cancelled) setMe(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Close dropdown on outside click / Esc
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  // When burger opens, close user menu; when user menu opens, close burger
  useEffect(() => {
    if (burgerOpen) setMenuOpen(false);
  }, [burgerOpen]);
  useEffect(() => {
    if (menuOpen) setBurgerOpen(false);
  }, [menuOpen]);

  // Close burger on resize to desktop
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 920) setBurgerOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const initials = useMemo(() => {
    if (!me) return "";
    const a = (me.firstName || "").trim().slice(0, 1).toUpperCase();
    const b = (me.lastName || "").trim().slice(0, 1).toUpperCase();
    return (a + b) || "U";
  }, [me]);

  function openMenu() {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setMenuOpen(true);
  }

  function closeMenuDelayed() {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMenuOpen(false), 800);
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      clearAllOrderStorage();
    } finally {
      setMe(null);
      setMenuOpen(false);
      setBurgerOpen(false);
      // soft refresh header state
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        const data = (await res.json()) as MeResponse;
        setMe(data.user ?? null);
      } catch {
        // ignore
      }
    }
  }

  return (
    <header className="ts-header">
      <Container>
        <div className="ts-headerBar">
          <Link
            className="ts-brand"
            href="/"
            onClick={() => {
              setBurgerOpen(false);
              setMenuOpen(false);
            }}
          >
            <span className="ts-brandTitle">TRUE SWEDEN</span>
            <span className="ts-brandSub">Premium shopping service</span>
          </Link>

          <nav className="ts-nav" aria-label="Основне меню">
            {NAV.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                onClick={() => {
                  setBurgerOpen(false);
                  setMenuOpen(false);
                }}
              >
                {i.label}
              </Link>
            ))}
          </nav>

          {/* Right: user + burger */}
          <div
            className="ts-headerRight"
            ref={menuRef}
            onMouseEnter={openMenu}
            onMouseLeave={closeMenuDelayed}
            style={{ display: "flex", alignItems: "center", gap: 10 }}
          >
            <button
              type="button"
              className="ts-iconPill"
              title={me ? `${me.firstName} ${me.lastName}` : "Увійти / Реєстрація"}
              aria-label="Меню користувача"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {me ? (
                <span className="ts-avatar" aria-hidden="true">
                  {initials}
                </span>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M20 21a8 8 0 1 0-16 0"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>

            {menuOpen && (
              <div className="ts-userPanel" role="menu" aria-label="Меню користувача">
                {me ? (
                  <div className="ts-userHeader">
                    <div className="ts-userName">
                      {me.firstName} {me.lastName}
                    </div>
                    <div className="ts-userEmail">{me.email}</div>
                  </div>
                ) : (
                  <div className="ts-userHeader">
                    <div className="ts-userName">Кабінет</div>
                    <div className="ts-userEmail">Увійди або зареєструйся</div>
                  </div>
                )}

                <div className="ts-userDivider" />

                <div className="ts-userLinks">
                  {!me ? (
                    <>
                      <Link href="/order" className="ts-userLink" onClick={() => setMenuOpen(false)}>
                        <span>Кошик</span>
                        <span aria-hidden>🛒</span>
                      </Link>

                      <Link href="/login" className="ts-userLink" onClick={() => setMenuOpen(false)}>
                        <span>Увійти</span>
                        <span aria-hidden>→</span>
                      </Link>

                      <Link href="/register" className="ts-userLink" onClick={() => setMenuOpen(false)}>
                        <span>Реєстрація</span>
                        <span aria-hidden>→</span>
                      </Link>

                      <Link href="/order-status" className="ts-userLink" onClick={() => setMenuOpen(false)}>
                        <span>Статус замовлення</span>
                        <span aria-hidden>→</span>
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link href="/account" className="ts-userLink" onClick={() => setMenuOpen(false)}>
                        <span>Мій кабінет</span>
                        <span aria-hidden>→</span>
                      </Link>

                      <Link href="/order" className="ts-userLink" onClick={() => setMenuOpen(false)}>
                        <span>Кошик</span>
                        <span aria-hidden>🛒</span>
                      </Link>

                      <Link href="/order-status" className="ts-userLink" onClick={() => setMenuOpen(false)}>
                        <span>Статус замовлення</span>
                        <span aria-hidden>→</span>
                      </Link>

                      <Link href="/messages" className="ts-userLink" onClick={() => setMenuOpen(false)}>
                        <span>Повідомлення</span>
                        <span aria-hidden>→</span>
                      </Link>

                      {me.role === "ADMIN" ? (
                        <Link href="/admin" className="ts-userLink" onClick={() => setMenuOpen(false)}>
                          <span>Адмінка</span>
                          <span aria-hidden>→</span>
                        </Link>
                      ) : null}

                      <button type="button" className="ts-userLink ts-userLinkDanger" onClick={logout}>
                        <span>Вийти</span>
                        <span aria-hidden>⎋</span>
                      </button>
                    </>
                  )}
                </div>

                <div className="ts-pillNote">
                  Оплата: після підтвердження замовлення ви отримаєте реквізити (оплата карткою). Повідомлення доступні
                  тільки у кабінеті після входу.
                </div>
              </div>
            )}

            {/* burger for mobile */}
            <button
              className="ts-burger"
              type="button"
              aria-label="Відкрити меню"
              aria-expanded={burgerOpen}
              onClick={() => setBurgerOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>

        {/* Mobile menu always in DOM, controlled by data-open like CSS expects */}
        <nav className="ts-mobileNav" data-open={burgerOpen ? "true" : "false"} aria-label="Мобільне меню">
          {NAV.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              onClick={() => {
                setBurgerOpen(false);
                setMenuOpen(false);
              }}
            >
              {i.label}
            </Link>
          ))}

          <div style={{ height: 8 }} />

          {!me ? (
            <>
              <Link href="/login" onClick={() => setBurgerOpen(false)}>
                Увійти
              </Link>
              <Link href="/register" onClick={() => setBurgerOpen(false)}>
                Реєстрація
              </Link>
              <Link href="/order-status" onClick={() => setBurgerOpen(false)}>
                Статус замовлення
              </Link>
            </>
          ) : (
            <>
              <Link href="/account" onClick={() => setBurgerOpen(false)}>
                Мій кабінет
              </Link>
              <Link href="/order-status" onClick={() => setBurgerOpen(false)}>
                Статус замовлення
              </Link>
              {me.role === "ADMIN" ? (
                <Link href="/admin" onClick={() => setBurgerOpen(false)}>
                  Адмінка
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setBurgerOpen(false);
                  logout();
                }}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  padding: "10px 10px",
                  borderRadius: 14,
                  border: "none",
                  background: "transparent",
                  color: "rgba(47,42,38,.90)",
                  cursor: "pointer",
                }}
              >
                Вийти
              </button>
            </>
          )}
        </nav>
      </Container>
    </header>
  );
}