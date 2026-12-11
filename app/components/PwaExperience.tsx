"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function PwaExperience() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsIos(ios);
    setIsInstalled(standalone);
    setOffline(!navigator.onLine);

    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = () => setIsInstalled(true);
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);

    window.addEventListener("beforeinstallprompt", onInstall);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setIsInstalled(true);
    setInstallPrompt(null);
  }

  if (isInstalled) return offline ? <div className="pwa-status pwa-offline">You are offline. Cached pages remain available.</div> : null;

  return (
    <>
      {offline && <div className="pwa-status pwa-offline">You are offline. Showing available offline content.</div>}
      {(installPrompt || isIos) && (
        <div className="pwa-install-bar" role="region" aria-label="Install Koombo Connectors">
          <div><strong>Koombo app</strong><span>{isIos ? "Install for faster access" : "Add to your home screen"}</span></div>
          {isIos ? (
            <button type="button" onClick={() => setShowGuide(true)}>Install guide</button>
          ) : (
            <button type="button" onClick={install} disabled={!installPrompt}>Install app</button>
          )}
        </div>
      )}
      {showGuide && (
        <div className="pwa-modal-backdrop" role="presentation" onMouseDown={() => setShowGuide(false)}>
          <section className="pwa-install-guide" role="dialog" aria-modal="true" aria-labelledby="install-title" onMouseDown={(event) => event.stopPropagation()}>
            <button className="pwa-guide-close" type="button" aria-label="Close installation guide" onClick={() => setShowGuide(false)}>×</button>
            <span className="auth-kicker">IPHONE INSTALLATION</span>
            <h2 id="install-title">Add Koombo to Home Screen</h2>
            <ol>
              <li>Open Koombo in Safari.</li>
              <li>Tap <strong>Share</strong> at the bottom of the browser.</li>
              <li>Choose <strong>Add to Home Screen</strong>.</li>
              <li>Tap <strong>Add</strong>, then open Koombo from your Home Screen.</li>
            </ol>
            <p>Safari will open the app in its own app-like window. This is the best supported iPhone installation method.</p>
            <button className="primary-button" type="button" onClick={() => setShowGuide(false)}>Got it</button>
          </section>
        </div>
      )}
    </>
  );
}
