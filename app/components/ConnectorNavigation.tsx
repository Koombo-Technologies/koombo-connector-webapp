"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

const desktopItems = [
  ["Home", "/dashboard", "home"],
  ["Links", "/invite-sellers", "link"],
  ["Sellers", "/dashboard?tab=Sellers", "users"],
  ["Earnings", "/dashboard?tab=Earnings", "chart"],
  ["Profile", "/profile", "user"],
] as const;

function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    home: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M9.5 19.5v-6h5v6",
    link: "M10 13.5 13.5 10M7.5 16.5l-1 1a3.54 3.54 0 0 1-5-5l4-4a3.54 3.54 0 0 1 5 0m6-3 1-1a3.54 3.54 0 0 1 5 5l-4 4a3.54 3.54 0 0 1-5 0",
    users: "M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 9a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm13 11v-2a4 4 0 0 0-3-3.87M16 1.13a4 4 0 0 1 0 7.75",
    chart: "M3 3v18h18M7 16l4-4 3 2 5-7",
    user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  };
  return <svg className="connector-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export default function ConnectorNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [tab, setTab] = useState("Home");

  useEffect(() => {
    if (typeof window === "undefined") return;
    setTab(new URLSearchParams(window.location.search).get("tab") || "Home");
  }, [pathname]);

  const publicPages = ["/", "/signin", "/signup", "/setup", "/onboarding"];
  if (publicPages.includes(pathname)) return null;

  const go = (href: string) => {
    if (href.includes("tab=Sellers")) setTab("Sellers");
    else if (href.includes("tab=Earnings")) setTab("Earnings");
    else if (href === "/dashboard") setTab("Home");
    router.push(href);
  };
  const active = (href: string) => {
    if (pathname === "/dashboard" && href === "/dashboard") return tab === "Home";
    if (href === "/invite-sellers" && pathname === "/invite-sellers") return true;
    if (pathname === "/profile" && href === "/profile") return true;
    if (pathname === "/dashboard" && href === "/dashboard?tab=Sellers") return tab === "Sellers";
    if (pathname === "/dashboard" && href === "/dashboard?tab=Earnings") return tab === "Earnings";
    return false;
  };

  const signOut = async () => {
    const token = window.localStorage.getItem("connector_token");
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_BASE || process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "https://koombo-back.onrender.com"}/api/connectors/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        keepalive: true,
      });
    } catch {}
    ["koombo_connector_session", "connector_token", "connector_id"].forEach((key) => window.localStorage.removeItem(key));
    window.location.replace("/signin");
  };

  return (
    <>
      <aside className="connector-desktop-nav" aria-label="Desktop navigation">
        <div className="connector-side-brand"><img src="/logo.png" alt="Koombo" /><div><strong>Koombo</strong><small>CONNECTOR</small></div></div>
        <nav>
          {desktopItems.map(([label, href, icon]) => (
            <button key={label} className={active(href) ? "active" : ""} onClick={() => go(href)}><Icon name={icon} /><span>{label}</span></button>
          ))}
        </nav>
        <button className="connector-signout" onClick={signOut}>Sign out</button>
      </aside>
      <nav className="connector-bottom-nav" aria-label="Main navigation">
        {desktopItems.map(([label, href, icon]) => (
          <button key={label} className={active(href) ? "active" : ""} onClick={() => go(href)}><Icon name={icon} /><span>{label}</span></button>
        ))}
      </nav>
    </>
  );
}
