"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function SplashPage() {
  const router = useRouter();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const rawSession = window.localStorage.getItem("koombo_connector_session");
      const token = window.localStorage.getItem("connector_token");
      let session: any = null;
      try { session = rawSession ? JSON.parse(rawSession) : null; } catch {}
      router.replace(session && token ? "/dashboard" : "/onboarding");
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [router]);

  return (
    <main className="splash-page">
      <div className="splash-mark">
        <Image src="/logo.png" alt="Koombo logo" width={96} height={96} priority />
      </div>
      <div className="splash-name"><strong>Koombo</strong><span>CONNECTOR</span></div>
      <div className="progress-track" aria-label="Loading"><span /></div>
    </main>
  );
}
