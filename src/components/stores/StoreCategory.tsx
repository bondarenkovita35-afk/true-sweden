import StoreLink3D from "./StoreLink3D";
import type { Shop } from "../../data/shops";

export default function StoreCategory({ title, shops }: { title: string; shops: Shop[] }) {
  return (
    <div className="ts-card ts-section" style={{ marginTop: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "baseline" }}>
        <h2 className="ts-h2" style={{ fontSize: 22 }}>{title}</h2>
        <div style={{ color: "rgba(47,42,38,.62)", fontSize: 12 }}>{shops.length} магазинів</div>
      </div>
      <div className="ts-divider" />
      <div className="ts-storeGrid">
        {shops.map((s) => (
          <StoreLink3D key={s.name} name={s.name} url={s.url} />
        ))}
      </div>
    </div>
  );
}
