import { ImageResponse } from "next/og";
import { brand } from "@/brand";

export const size = { width: 48, height: 48 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: brand.colors.brand, borderRadius: 14 }}>
        <svg width="30" height="30" viewBox="0 0 16 16">
          {brand.logoBars.map(([x, y, w, h]) => (
            <rect key={x} x={x} y={y} width={w} height={h} rx={w / 2} fill={brand.colors["on-brand"]} />
          ))}
        </svg>
      </div>
    ),
    size,
  );
}
