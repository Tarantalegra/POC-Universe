import { ImageResponse } from "next/og";
import { brand } from "@/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: brand.colors.brand }}>
        <svg width="104" height="104" viewBox="0 0 16 16">
          {brand.logoBars.map(([x, y, w, h]) => (
            <rect key={x} x={x} y={y} width={w} height={h} rx={w / 2} fill={brand.colors["on-brand"]} />
          ))}
        </svg>
      </div>
    ),
    size,
  );
}
