import type { MetadataRoute } from "next";
import { brand } from "@/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: brand.fullName,
    short_name: brand.name,
    description: brand.slogan.en,
    start_url: "/",
    display: "standalone",
    background_color: brand.colors.app,
    theme_color: brand.colors.app,
    icons: [{ src: brand.logo.appIcon, sizes: "512x512", type: "image/png" }],
  };
}
