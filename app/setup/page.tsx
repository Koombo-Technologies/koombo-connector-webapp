"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getApiBaseUrl } from "../../lib/auth-config";

export default function ConnectorSetupPage() {
  const router = useRouter();
  const [network, setNetwork] = useState("");
  const [phone, setPhone] = useState("");
  const [providers, setProviders] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("connector_token");
    if (!token) { router.replace("/signin"); return; }
    fetch(`${getApiBaseUrl()}/api/connectors/payout-settings/providers`)
      .then((response) => response.json())
      .then((data) => setProviders(Array.isArray(data.providers) ? data.providers : []))
      .catch(() => setProviders([]));

    const connectorId = localStorage.getItem("connector_id") || "";
    if (!connectorId) { router.replace("/signin"); return; }
    fetch(`${getApiBaseUrl()}/api/connectors/${encodeURIComponent(connectorId)}/payout-settings`, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: "include",
    }).then(async (response) => {
      if (!response.ok) return;
      const data = await response.json();
      setNetwork(data.payoutSettings?.mobileMoneyNetwork || "");
      setPhone(data.payoutSettings?.mobileMoneyNumber || "");
    }).catch(() => undefined);
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!network || !phone.trim()) { setError("Choose a network and enter your mobile money number."); return; }
    const token = localStorage.getItem("connector_token") || "";
    const connectorId = localStorage.getItem("connector_id") || "";
    if (!token || !connectorId) { router.replace("/signin"); return; }

    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${getApiBaseUrl()}/api/connectors/${encodeURIComponent(connectorId)}/payout-settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        credentials: "include",
        body: JSON.stringify({ mobileMoneyNetwork: network, mobileMoneyNumber: phone.trim() }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Could not save payout setup.");

      const raw = localStorage.getItem("koombo_connector_session");
      let session: any = {};
      try { session = raw ? JSON.parse(raw) : {}; } catch {}
      localStorage.setItem("koombo_connector_session", JSON.stringify({
        ...session,
        mobileMoneyNetwork: network,
        mobileMoneyNumber: phone.trim(),
      }));
      router.replace("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save payout setup.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <Link href="/" className="auth-brand" aria-label="Koombo Connector home"><span className="brand-mark">K</span><div><strong>Koombo</strong><small>CONNECTOR</small></div></Link>
      <section className="auth-card">
        <span className="auth-kicker">ONE LAST STEP</span>
        <h1>Set up payouts</h1>
        <p className="auth-subtitle">Add the Ghana Mobile Money account where your commissions will be paid.</p>
        <form onSubmit={submit}>
          <label>Mobile money network
            <select name="network" value={network} onChange={(event) => setNetwork(event.target.value)} required disabled={loading}>
              <option value="">Choose network</option>
              {providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}
            </select>
          </label>
          <label>Mobile money number
            <input name="phone" type="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="024 123 4567" required disabled={loading} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Saving..." : "Complete setup"} <span>→</span></button>
        </form>
      </section>
      <style>{`.auth-card select{width:100%;height:54px;border:1px solid #ddd7e4;border-radius:13px;background:white;padding:0 15px}.auth-card select:focus{border-color:#5420A8;box-shadow:0 0 0 3px rgba(84,32,168,.08);outline:none}`}</style>
    </main>
  );
}
