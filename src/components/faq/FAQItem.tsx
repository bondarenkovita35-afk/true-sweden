"use client";

import { useState } from "react";

export default function FAQItem({
  question,
  answer,
}: {
  question: string;
  answer: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="ts-card" style={{ padding: 16 }}>
      <button
        onClick={() => setOpen((v) => !v)}
        style={{
          all: "unset",
          cursor: "pointer",
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontWeight: 600,
        }}
      >
        <span>{question}</span>
        <span style={{ fontSize: 20 }}>{open ? "–" : "+"}</span>
      </button>

      {open && (
        <div
          style={{
            marginTop: 12,
            fontSize: 14,
            lineHeight: 1.7,
            color: "rgba(47,42,38,.75)",
          }}
        >
          {answer}
        </div>
      )}
    </div>
  );
}
