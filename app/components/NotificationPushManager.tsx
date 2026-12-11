"use client";

import { useEffect, useState } from "react";
import { getApiBaseUrl } from "../../lib/auth-config";

function base64UrlToUint8Array(value: string) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  const raw = atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export default function NotificationPushManager() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if ("Notification" in window) setPermission(Notification.permission);
  }, []);

  async function enableNotifications() {
    setBusy(true);
    setMessage("");
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        throw new Error("Push notifications are not supported in this browser.");
      }
      const nextPermission = await Notification.requestPermission();
      setPermission(nextPermission);
      if (nextPermission !== "granted") throw new Error("Notification permission was not granted.");

      const token = localStorage.getItem("connector_token") || "";
      const connectorId = localStorage.getItem("connector_id") || "";
      if (!token || !connectorId) throw new Error("Sign in again to enable notifications.");

      const configResponse = await fetch(`${getApiBaseUrl()}/api/connectors/${encodeURIComponent(connectorId)}/push/vapid-public-key`, {
        credentials: "include",
        headers: { Authorization: `Bearer ${token}` },
      });
      const config = await configResponse.json().catch(() => null);
      if (!configResponse.ok || !config?.configured || !config.publicKey) throw new Error("Push notifications are not configured by the server yet.");

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToUint8Array(config.publicKey).buffer,
        });
      }

      const response = await fetch(`${getApiBaseUrl()}/api/connectors/${encodeURIComponent(connectorId)}/push/subscription`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      if (!response.ok) throw new Error("Could not save the push subscription.");
      setMessage("Notifications enabled.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to enable notifications.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="push-notification-card">
      <div><strong>Push notifications</strong><span>{permission === "granted" ? "Enabled" : "Get referral and rewards updates"}</span></div>
      <button type="button" onClick={enableNotifications} disabled={busy || permission === "denied"}>{busy ? "Enabling..." : permission === "granted" ? "Check settings" : "Enable"}</button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
