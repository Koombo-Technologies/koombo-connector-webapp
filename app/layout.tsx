import type { Metadata, Viewport } from "next";
// @ts-ignore: Next.js processes global CSS imports through its bundler.
import "./globals.css";
import ConnectorNavigation from "./components/ConnectorNavigation";
import PwaExperience from "./components/PwaExperience";

export const metadata: Metadata = {
  title: "Koombo Connectors",
  description: "Grow your network and earn with Koombo",
  applicationName: "Koombo Connectors",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Koombo",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#5420A8",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <PwaExperience />
        <ConnectorNavigation />
        {children}
      </body>
    </html>
  );
}
