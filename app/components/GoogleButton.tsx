"use client";

import { useEffect, useRef, useState } from "react";
import { GOOGLE_CLIENT_ID } from "../../lib/auth-config";

declare global {
  interface Window { google?: any }
}

const SRC = "https://accounts.google.com/gsi/client";
const SCRIPT_ID = "google-identity-services";

export function googleOriginSetupMessage(): string {
  if (typeof window === "undefined") return "";
  return `Google blocked this sign-in because ${window.location.origin} is not authorized for this OAuth client. Add ${window.location.origin} under Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID → Authorized JavaScript origins. Email and password sign-in remains available.`;
}

let scriptPromise: Promise<void> | null = null;
let initializedClientId = "";
let activeCredentialHandler: ((credential: string) => void) | null = null;

function loadGsi(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Google sign-in is only available in a browser."));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
      const created = !script;
      if (!script) {
        script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src = SRC;
        script.async = true;
        script.defer = true;
      }
      const timeout = window.setTimeout(() => {
        scriptPromise = null;
        reject(new Error("Google sign-in took too long to load."));
      }, 15000);
      script.addEventListener("load", () => {
        window.clearTimeout(timeout);
        if (window.google?.accounts?.id) resolve();
        else reject(new Error("Google sign-in loaded without its identity service."));
      }, { once: true });
      script.addEventListener("error", () => {
        window.clearTimeout(timeout);
        scriptPromise = null;
        reject(new Error("Google sign-in could not load. Check your network and Google OAuth configuration."));
      }, { once: true });
      if (created) document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export default function GoogleButton({
  onCredential,
  text = "continue_with",
  disabled = false,
  onError,
}: {
  onCredential: (credential: string) => void;
  text?: "signin_with" | "signup_with" | "continue_with";
  disabled?: boolean;
  onError?: (message: string) => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const cb = useRef(onCredential);
  const errorCb = useRef(onError);
  cb.current = onCredential;
  errorCb.current = onError;
  const [failure, setFailure] = useState("");

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !holder.current) return;
    let cancelled = false;
    const handler = (credential: string) => cb.current(credential);
    activeCredentialHandler = handler;
    loadGsi()
      .then(() => {
        if (cancelled || !holder.current) return;
        if (initializedClientId !== GOOGLE_CLIENT_ID) {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: (result: { credential?: string }) => {
              if (result?.credential) activeCredentialHandler?.(result.credential);
              else errorCb.current?.("Google did not return an ID token. Try email and password instead.");
            },
          });
          initializedClientId = GOOGLE_CLIENT_ID;
        }
        holder.current.innerHTML = "";
        window.google.accounts.id.renderButton(holder.current, {
          type: "standard", theme: "outline", size: "large", text,
          shape: "rectangular", logo_alignment: "left",
          width: Math.min(400, Math.max(240, holder.current.offsetWidth || 360)),
        });
      })
      .catch((cause: unknown) => {
        const message = cause instanceof Error ? cause.message : "Google sign-in could not load.";
        const setupHint = /network|load|identity|configuration/i.test(message) ? ` ${googleOriginSetupMessage()}` : "";
        setFailure(`${message}${setupHint}`);
        errorCb.current?.(`${message}${setupHint}`);
      });
    return () => {
      cancelled = true;
      if (activeCredentialHandler === handler) activeCredentialHandler = null;
    };
  }, [text]);

  if (!GOOGLE_CLIENT_ID) {
    return <p role="status" className="google-unavailable">Google sign-in is unavailable until NEXT_PUBLIC_GOOGLE_CLIENT_ID is configured.</p>;
  }
  if (failure) return <p role="status" className="form-error">{failure} You can use email and password instead.</p>;
  return <div ref={holder} aria-busy={disabled} className={disabled ? "google-button is-disabled" : "google-button"} />;
}
