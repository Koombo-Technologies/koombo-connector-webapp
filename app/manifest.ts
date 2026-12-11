import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Koombo Connectors",
    short_name: "Koombo",
    description: "Manage referrals, connect sellers and track Koombo earnings.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    orientation: "portrait-primary",
    background_color: "#F8F6F1",
    theme_color: "#5420A8",
    categories: ["business", "finance", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Dashboard", short_name: "Dashboard", url: "/dashboard", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Invite sellers", short_name: "Invite", url: "/invite-sellers", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Withdraw", short_name: "Withdraw", url: "/withdraw", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
