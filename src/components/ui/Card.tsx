"use client";

import React from "react";

export default function Card({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  return (
    // ВАЖНО: position:relative + overflow:hidden, но без overlay, который блокирует клики
    <section className="ts-card ts-section">
      {title ? (
        <div style={{ marginBottom: 12 }}>
          <h2 className="ts-h2" style={{ margin: 0 }}>
            {title}
          </h2>
        </div>
      ) : null}
      {children}
      </section>
  );
}

