"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { getApiBaseUrl } from "../../lib/auth-config";
import { getSellerAppUrl } from "../../lib/seller-app-url";

export default function InviteSellersPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [link, setLink] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("connector_token");
    if (!token) { location.replace("/signin"); return; }
    fetch(`${getApiBaseUrl()}/api/connectors/auth/me`, {
      credentials: "include",
      headers: { Authorization: `Bearer ${token}` },
    }).then(async (res) => {
      const data = await res.json().catch(() => null);
      const profile = data?.connector || data?.profile || data?.user;
      const referralCode = profile?.referralCode || "";
      setCode(referralCode);
      if (referralCode) {
        const sellerPath = getSellerAppUrl(`/seller/setup?ref=${encodeURIComponent(referralCode)}`);
        const inviteLink = sellerPath.startsWith("http") ? sellerPath : `${window.location.origin}${sellerPath}`;
        setLink(inviteLink);
        window.localStorage.setItem("koombo_connector_referral_link", inviteLink);
        void QRCode.toDataURL(inviteLink, { width: 360, margin: 2, color: { dark: "#5420A8", light: "#FFFFFF" } })
          .then(setQrDataUrl)
          .catch(() => setQrDataUrl(""));
      }
    }).catch(() => setNotice("Could not load your invite link.")).finally(() => setLoading(false));
  }, []);

  async function copy() {
    if (!link) return;
    await navigator.clipboard?.writeText(link);
    setNotice("Invite link copied!");
  }

  async function share() {
    if (!link) return;
    try {
      if (navigator.share) await navigator.share({ title: "Join Koombo as a seller", text: "Create your seller account and list products on Koombo.", url: link });
      else await copy();
    } catch (error) {
      if ((error as DOMException)?.name !== "AbortError") await copy();
    }
  }

  async function shareNative() {
    if (!link) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Join Koombo as a seller", text: "Create your seller account and list products on Koombo.", url: link });
        setNotice("Invite shared!");
      } else {
        await copy();
      }
    } catch (error) {
      if ((error as DOMException)?.name !== "AbortError") await copy();
    }
  }

  function shareTo(platform: "whatsapp" | "instagram" | "x") {
    if (!link) return;
    const text = `Join Koombo as a seller and list your products: ${link}`;
    const destinations = {
      whatsapp: `https://wa.me/?text=${encodeURIComponent(text)}`,
      instagram: "https://www.instagram.com/",
      x: `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`,
    };
    if (platform === "instagram") {
      void navigator.clipboard?.writeText(text);
      setNotice("Instagram opened. Paste the copied invite text into your post or message.");
    } else {
      setNotice("");
    }
    window.open(destinations[platform], "_blank", "noopener,noreferrer");
  }

  return (
    <main className="dashboard-page min-h-dvh bg-[#f5f3ee] font-['DM_Sans',system-ui,sans-serif] text-[#1d1727]">
      <div className="dashboard-shell">
        <header className="dashboard-header"><div><p>Grow your network</p><h1>Invite sellers</h1></div><button className="notification" aria-label="Back" onClick={() => router.push("/dashboard")}>←</button></header>
        <section className="section-view">
          <div className="invite-card">
            <span className="auth-kicker">YOUR UNIQUE SELLER LINK</span>
            <h2>Help sellers join and list products</h2>
            <p className="section-lead">Share this link. Sellers who create an account through it appear in your Sellers list and referral stats.</p>
            {loading ? <div className="invite-loading">Loading link...</div> : (
              <>
                <label className="invite-link-label">Referral link
                  <input readOnly value={link} onFocus={(e) => e.target.select()} />
                </label>
                <div className="invite-code">Referral code <strong>{code || "Unavailable"}</strong></div>
                <div className="invite-actions"><button className="withdraw-submit" onClick={copy} disabled={!link}>Copy link</button><button className="invite-share" onClick={shareNative} disabled={!link}>Share</button></div>
                <div className="social-share-options" aria-label="Share invite">
                  <button className="social-whatsapp" onClick={() => shareTo("whatsapp")} disabled={!link}>WhatsApp</button>
                  <button className="social-instagram" onClick={() => shareTo("instagram")} disabled={!link}>Instagram</button>
                  <button className="social-x" onClick={() => shareTo("x")} disabled={!link}>X</button>
                </div>
                {notice && <p className="withdraw-message" role="status">{notice}</p>}
                {qrDataUrl && <div className="qr-code-container"><img src={qrDataUrl} alt="QR Code for invite link" className="qr-code" /><p className="qr-code-notice">Scan this QR code to share your invite link directly.</p></div>}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
