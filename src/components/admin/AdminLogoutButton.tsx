"use client";

import { useRouter } from "next/navigation";

export default function AdminLogoutButton() {
  const r = useRouter();

  async function logout() {
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
    } finally {
      r.push("/admin-login");
      r.refresh();
    }
  }

  return (
    <button className="ts-btn ts-btnGhost" type="button" onClick={logout}>
      Вийти
    </button>
  );
}
