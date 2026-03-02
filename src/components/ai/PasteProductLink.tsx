"use client";
import { useState } from "react";
export default function PasteProductLink(){
  const [link,setLink]=useState("");
  return (
    <div style={{display:"grid",gap:8}}>
      <strong>Крок 2:</strong> Додайте посилання на товар
      <input value={link} onChange={(e)=>setLink(e.target.value)} placeholder="https://..." style={{width:"100%",padding:12,borderRadius:14,border:"1px solid rgba(47,42,38,.14)",background:"rgba(245,236,226,.40)"}} />
    </div>
  );
}
