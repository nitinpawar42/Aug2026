import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DivyaKala Sacred Sculptures",
    short_name: "DivyaKala",
    description: "God, Goddess and Saint sculptures delivered across India.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6efe4",
    theme_color: "#6f1d1b",
    lang: "en-IN",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
