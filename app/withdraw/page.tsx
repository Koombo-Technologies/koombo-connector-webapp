"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getApiBaseUrl } from "../../lib/auth-config";

const THRESHOLD = 200;

const NETWORKS = [
  { id: "MTN", dot: "#ffcc00" },
  { id: "Telecel", dot: "#e60000" },
  { id: "AirtelTigo", dot: "#1b4fd8" },
];

const money = (n: number) =>
  n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const groupPhone = (d: string) => [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)].filter(Boolean).join(" ");

function normalisePhone(raw: string) {
  let d = (raw || "").replace(/\D/g, "");
  if (d.startsWith("233") && d.length >= 12) d = "0" + d.slice(3);
  return d.slice(0, 10);
}

function useCountUp(target: number, duration = 1200) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setValue(target * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function Lock({ open }: { open: boolean }) {
  return (
    <svg className={`wd-lock${open ? " is-open" : ""}`} viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path className="wd-shackle" d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <rect x="5" y="11" width="14" height="10" rx="3" fill="currentColor" />
    </svg>
  );
}

export default function WithdrawPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [armed, setArmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState("");
  const [available, setAvailable] = useState(0);
  const [apiMinimum, setApiMinimum] = useState(THRESHOLD);
  const [amount, setAmount] = useState(String(THRESHOLD));
  const [network, setNetwork] = useState("");
  const [phone, setPhone] = useState("");

  const minimum = Math.max(apiMinimum, THRESHOLD);
  const unlocked = available >= minimum;
  const remaining = Math.max(0, minimum - available);
  const progress = Math.min(1, available / minimum);
  const shownBalance = useCountUp(loading ? 0 : available);

  const amountNum = Number(amount);
  const amountError =
    !amount ? "" :
    amountNum < minimum ? `Minimum withdrawal is GH₵ ${money(minimum)}` :
    amountNum > available ? "That's more than your available balance" : "";
  const canSubmit = unlocked && !!network && phone.length === 10 && !!amount && !amountError && !submitting;

  useEffect(() => {
    const token = localStorage.getItem("connector_token");
    const id = localStorage.getItem("connector_id");
    if (!token || !id) { location.replace("/signin"); return; }
    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${getApiBaseUrl()}/api/connectors/${id}/ledger-summary`, { headers }),
      fetch(`${getApiBaseUrl()}/api/connectors/auth/me`, { headers }),
    ]).then(async ([summaryRes, meRes]) => {
      const summary = await summaryRes.json().catch(() => null);
      const me = await meRes.json().catch(() => null);
      const connector = me?.connector || me?.profile || me?.user;
      if (summary?.success) {
        const min = Math.max(Number(summary.summary?.minimumWithdrawalAmount || 0), THRESHOLD);
        setAvailable(Number(summary.summary?.availableBalance || 0));
        setApiMinimum(min);
        setAmount(String(min));
      }
      setNetwork(connector?.mobileMoneyNetwork || "");
      setPhone(normalisePhone(connector?.mobileMoneyNumber || ""));
    }).catch(() => setMessage("Could not load your balance. Check your connection and refresh.")).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading) return;
    const t = setTimeout(() => setArmed(true), 200);
    return () => clearTimeout(t);
  }, [loading]);

  async function submit() {
    const token = localStorage.getItem("connector_token");
    const id = localStorage.getItem("connector_id");
    if (!token || !id || !canSubmit) return;
    setSubmitting(true);
    setMessage("");
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/connectors/${id}/withdrawals/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: amountNum, mobileMoneyNumber: phone, mobileMoneyNetwork: network }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.error || "Withdrawal request failed.");
      setDone(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Withdrawal request failed.");
    } finally { setSubmitting(false); }
  }

  return (
    <main className="wd-page">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className="wd-shell">
        <header className="wd-header">
          <button className="wd-back" aria-label="Back to dashboard" onClick={() => router.push("/dashboard")}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <h1>Withdraw</h1>
        </header>

        {loading ? (
          <div className="wd-skeleton" aria-busy="true" aria-label="Loading balance" />
        ) : done ? (
          <section className="wd-success" role="status">
            <svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true">
              <circle className="wd-ring" cx="32" cy="32" r="28" fill="none" strokeWidth="4" />
              <path className="wd-tick" d="M20 33l8 8 16-17" fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h2>Withdrawal requested</h2>
            <p>GH₵ {money(amountNum)} to {network} {groupPhone(phone)} is on its way into processing.</p>
            <button className="wd-submit" onClick={() => router.push("/dashboard")}>Back to dashboard</button>
          </section>
        ) : (
          <>
            <section className={`wd-hero${unlocked ? " is-unlocked" : ""}`}>
              <div className="wd-hero-top">
                <span>Available balance</span>
                <span className="wd-chip">
                  <Lock open={unlocked} />
                  {unlocked ? "Ready to withdraw" : `GH₵ ${money(remaining)} to go`}
                </span>
              </div>
              <strong className="wd-balance"><small>GH₵</small>{money(shownBalance)}</strong>

              <div className="wd-track" role="progressbar" aria-valuemin={0} aria-valuemax={minimum} aria-valuenow={Math.min(available, minimum)} aria-label="Progress to withdrawal minimum">
                <div className="wd-fill" style={{ transform: `scaleX(${armed ? progress : 0})` }} />
                <div className="wd-flag"><i />GH₵ {minimum.toFixed(0)}</div>
              </div>

              <p className="wd-hero-note">
                {unlocked
                  ? `You've passed the GH₵ ${money(minimum)} minimum. Choose where to send it.`
                  : `You can only withdraw once your balance reaches GH₵ ${money(minimum)}.`}
              </p>
            </section>

            <section className={`wd-form${unlocked ? "" : " is-locked"}`} aria-disabled={!unlocked}>
              <fieldset disabled={!unlocked || submitting}>
                <legend>Send to</legend>
                <div className="wd-networks" role="radiogroup" aria-label="Mobile money network">
                  {NETWORKS.map((n) => (
                    <button key={n.id} type="button" role="radio" aria-checked={network === n.id}
                      className={`wd-net${network === n.id ? " is-on" : ""}`} onClick={() => setNetwork(n.id)}>
                      <span className="wd-dot" style={{ background: n.dot }} />{n.id}
                    </button>
                  ))}
                </div>

                <label className="wd-field">
                  <span>Mobile money number</span>
                  <input inputMode="numeric" autoComplete="tel" value={groupPhone(phone)} placeholder="0XX XXX XXXX"
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} />
                </label>

                <label className="wd-field">
                  <span>Amount</span>
                  <div className={`wd-amount${amountError ? " has-error" : ""}`}>
                    <b>GH₵</b>
                    <input type="number" inputMode="decimal" min={minimum} max={available} value={amount}
                      onChange={(e) => setAmount(e.target.value)} />
                  </div>
                  {amountError && <em className="wd-error">{amountError}</em>}
                </label>

                <div className="wd-quick">
                  <button type="button" onClick={() => setAmount(String(minimum))}>Minimum</button>
                  <button type="button" onClick={() => setAmount(String(Math.floor(available)))}>Everything</button>
                </div>
              </fieldset>

              {message && <p className="wd-message" role="alert">{message}</p>}

              <button className="wd-submit" disabled={!canSubmit} onClick={submit}>
                {submitting ? "Sending request…" : unlocked ? "Request withdrawal" : `Unlocks at GH₵ ${money(minimum)}`}
              </button>
            </section>
          </>
        )}
      </div>
    </main>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=DM+Sans:wght@400;500;600&display=swap');

.wd-page{--ink:#15102a;--paper:#eeedf7;--card:#fff;--violet:#6a4cff;--mint:#19c37d;--amber:#ffb938;--line:#dcd9ec;--muted:#6b6685;--spring:cubic-bezier(.34,1.56,.64,1);
  min-height:100dvh;background:var(--paper);color:var(--ink);font-family:'DM Sans',system-ui,sans-serif;padding:16px}
.wd-page *{box-sizing:border-box}
.wd-shell{max-width:460px;margin:0 auto;display:grid;gap:14px}

.wd-header{display:flex;align-items:center;gap:12px;padding:4px 0 2px}
.wd-header h1{margin:0;font:800 28px/1 'Bricolage Grotesque',system-ui,sans-serif;letter-spacing:-.02em}
.wd-back{width:42px;height:42px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--ink);display:grid;place-items:center;cursor:pointer;transition:transform .25s var(--spring)}
.wd-back:hover{transform:translateX(-3px)}

.wd-hero{position:relative;overflow:hidden;border-radius:28px;padding:22px 22px 24px;color:#fff;
  background:radial-gradient(120% 90% at 100% 0%,rgba(106,76,255,.55),transparent 60%),var(--ink);
  animation:wd-rise .7s var(--spring) both}
.wd-hero-top{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:14px;color:rgba(255,255,255,.72)}
.wd-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 12px 6px 9px;border-radius:999px;background:rgba(255,255,255,.12);color:#fff;font-weight:600;font-size:13px;transition:background .5s,color .5s}
.is-unlocked .wd-chip{background:var(--mint);color:#06281a}
.wd-balance{display:block;margin:18px 0 22px;font:800 clamp(40px,12vw,54px)/1 'Bricolage Grotesque',system-ui,sans-serif;letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.wd-balance small{font-size:.42em;font-weight:600;margin-right:8px;opacity:.7;letter-spacing:0}

.wd-lock .wd-shackle{transform-origin:16px 11px;transition:transform .6s var(--spring)}
.wd-lock.is-open .wd-shackle{transform:translateY(-2px) rotate(-28deg)}

.wd-track{position:relative;height:14px;border-radius:999px;background:rgba(255,255,255,.14);margin-right:64px}
.wd-fill{position:absolute;inset:0;border-radius:inherit;transform-origin:left center;transform:scaleX(0);
  background:linear-gradient(90deg,var(--violet),#a28bff);transition:transform 1.3s cubic-bezier(.22,1,.36,1),background .6s;overflow:hidden}
.is-unlocked .wd-fill{background:linear-gradient(90deg,#12a86b,var(--mint))}
.is-unlocked .wd-fill::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.55) 50%,transparent 70%);transform:translateX(-100%);animation:wd-sheen 1.1s .9s ease-out 1 forwards}
.wd-flag{position:absolute;left:calc(100% + 10px);top:50%;transform:translateY(-50%);display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;white-space:nowrap;color:var(--amber)}
.wd-flag i{width:10px;height:10px;border-radius:50%;background:var(--amber);animation:wd-pulse 1.8s ease-out infinite}
.is-unlocked .wd-flag{color:var(--mint)}
.is-unlocked .wd-flag i{background:var(--mint);animation:none}
.wd-hero-note{margin:16px 0 0;font-size:14px;line-height:1.5;color:rgba(255,255,255,.78);max-width:34ch}

.wd-form{background:var(--card);border-radius:28px;padding:22px;display:grid;gap:16px;border:1px solid var(--line);animation:wd-rise .7s .12s var(--spring) both;transition:background .4s}
.wd-form fieldset{border:0;margin:0;padding:0;display:grid;gap:16px;min-width:0;transition:opacity .5s,filter .5s}
.wd-form.is-locked fieldset{opacity:.45;filter:grayscale(1)}
.wd-form legend{padding:0;margin-bottom:12px;font-weight:600;font-size:15px}

.wd-networks{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.wd-net{display:flex;align-items:center;justify-content:center;gap:7px;height:48px;border-radius:14px;border:1.5px solid var(--line);background:#fff;font:600 14px 'DM Sans',sans-serif;color:var(--ink);cursor:pointer;transition:transform .3s var(--spring),border-color .2s,background .2s}
.wd-net:active{transform:scale(.95)}
.wd-net.is-on{border-color:var(--ink);background:var(--ink);color:#fff;transform:translateY(-2px)}
.wd-dot{width:10px;height:10px;border-radius:50%}

.wd-field{display:grid;gap:7px}
.wd-field>span{font-size:14px;font-weight:600}
.wd-field input{width:100%;height:52px;border-radius:14px;border:1.5px solid var(--line);background:#fff;padding:0 14px;font:500 17px 'DM Sans',sans-serif;color:var(--ink);transition:border-color .2s,box-shadow .2s}
.wd-field input:focus,.wd-amount:focus-within{outline:none;border-color:var(--violet);box-shadow:0 0 0 4px rgba(106,76,255,.16)}
.wd-amount{display:flex;align-items:center;border:1.5px solid var(--line);border-radius:14px;background:#fff;padding-left:14px;transition:border-color .2s,box-shadow .2s}
.wd-amount b{color:var(--muted);font-weight:600}
.wd-amount input{border:0!important;box-shadow:none!important;font-variant-numeric:tabular-nums;font-weight:600}
.wd-amount.has-error{border-color:#d93a3a}
.wd-error{font-style:normal;font-size:13px;color:#c22d2d}
.wd-quick{display:flex;gap:8px}
.wd-quick button{height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--paper);font:600 13px 'DM Sans',sans-serif;color:var(--ink);cursor:pointer;transition:transform .25s var(--spring)}
.wd-quick button:active{transform:scale(.94)}

.wd-message{margin:0;padding:12px 14px;border-radius:14px;background:#fdecec;color:#a42626;font-size:14px;animation:wd-rise .4s var(--spring) both}

.wd-submit{height:56px;border:0;border-radius:18px;background:var(--violet);color:#fff;font:600 16px 'DM Sans',sans-serif;cursor:pointer;transition:transform .3s var(--spring),background .3s,box-shadow .3s;box-shadow:0 10px 24px -10px rgba(106,76,255,.8);width:100%}
.wd-submit:hover:not(:disabled){transform:translateY(-2px)}
.wd-submit:active:not(:disabled){transform:scale(.97)}
.wd-submit:disabled{background:#d6d3e6;color:#8c88a3;box-shadow:none;cursor:not-allowed}

.wd-success{background:var(--card);border:1px solid var(--line);border-radius:28px;padding:36px 24px;text-align:center;display:grid;justify-items:center;gap:10px;animation:wd-rise .6s var(--spring) both}
.wd-success h2{margin:8px 0 0;font:800 24px 'Bricolage Grotesque',sans-serif}
.wd-success p{margin:0 0 14px;color:var(--muted);line-height:1.5;max-width:30ch}
.wd-ring{stroke:var(--mint);stroke-dasharray:176;stroke-dashoffset:176;animation:wd-draw .7s .1s ease-out forwards}
.wd-tick{stroke:var(--mint);stroke-dasharray:44;stroke-dashoffset:44;animation:wd-draw .45s .65s ease-out forwards}
.wd-skeleton{height:260px;border-radius:28px;background:linear-gradient(100deg,#e2dff1 30%,#efedf9 50%,#e2dff1 70%);background-size:200% 100%;animation:wd-shimmer 1.2s linear infinite}

.wd-page button:focus-visible,.wd-page input:focus-visible{outline:3px solid var(--violet);outline-offset:2px}

@keyframes wd-rise{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}
@keyframes wd-sheen{to{transform:translateX(100%)}}
@keyframes wd-pulse{0%{box-shadow:0 0 0 0 rgba(255,185,56,.7)}100%{box-shadow:0 0 0 12px rgba(255,185,56,0)}}
@keyframes wd-draw{to{stroke-dashoffset:0}}
@keyframes wd-shimmer{to{background-position:-200% 0}}

@media (prefers-reduced-motion:reduce){
  .wd-page *,.wd-page *::before,.wd-page *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
}
`;