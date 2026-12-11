"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getApiBaseUrl } from "../../lib/auth-config";
import NotificationPushManager from "../components/NotificationPushManager";

type Notice = { id: string; title: string; body: string; createdAt: string; read: boolean };

const display = "font-['Manrope',sans-serif]";
const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5420A8] focus-visible:ring-offset-2";
const roundBtn = `grid h-11 w-11 place-items-center rounded-2xl border border-[#ebe7ec] bg-white font-bold text-[#5420A8] transition hover:bg-[#f1ecfa] active:scale-95 ${focus}`;

function timeAgo(iso: string) {
	const s = (Date.now() - new Date(iso).getTime()) / 1000;
	if (!isFinite(s) || s < 0) return "";
	if (s < 3600) return `${Math.max(1, Math.floor(s / 60))} min ago`;
	if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
	return `${Math.floor(s / 86400)} d ago`;
}

export default function NotificationsPage() {
	const router = useRouter();
	const [items, setItems] = useState<Notice[]>([]);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		localStorage.setItem("kd_notif_seen", "1");
		const token = localStorage.getItem("connector_token");
		const id = localStorage.getItem("connector_id");
		if (!token) { location.replace("/signin"); return; }
		(async () => {
			try {
				// Adjust this endpoint to match your backend
				const res = await fetch(`${getApiBaseUrl()}/api/connectors/${encodeURIComponent(String(id))}/notifications`, {
					credentials: "include", headers: { Authorization: `Bearer ${token}` },
				});
				if (res.ok) {
					const d = await res.json().catch(() => null);
					setItems((d?.notifications || []).map((n: any) => ({
						id: String(n.id || n._id), title: n.title || "Update", body: n.body || n.message || "", createdAt: n.createdAt, read: !!n.read,
					})));
				}
			} catch { /* show empty state */ }
			setLoading(false);
		})();
	}, []);

	const hasUnread = items.some((n) => !n.read);

	return (
		<main className="dashboard-page min-h-dvh bg-[#f5f3ee] font-['DM_Sans',system-ui,sans-serif] text-[#1d1727]">
			<aside className="desktop-side">
				<div className="side-brand"><img src="/logo.png" alt="Koombo" /><div><strong>Koombo</strong><small>CONNECTOR</small></div></div>
				<nav>{[["Home", "/dashboard"], ["Notifications", "/notifications"], ["Profile", "/profile"]].map(([label, href]) => <button key={href} className={href === "/nortification" ? "active" : ""} onClick={() => router.push(href)}>{label}</button>)}</nav>
				<button className="signout" onClick={() => { localStorage.removeItem("koombo_connector_session"); localStorage.removeItem("connector_token"); localStorage.removeItem("connector_id"); location.href = "/signin"; }}>Sign out</button>
			</aside>
			<div className="dashboard-shell">
				<header className="dashboard-header"><div><p>KOOMBO CONNECTOR</p><h1>Notifications</h1></div><button className={roundBtn} aria-label="Back to dashboard" onClick={() => router.push("/dashboard")}>←</button></header>
			<section className="mx-auto max-w-[880px] px-[18px] pb-12 lg:px-8">
				<NotificationPushManager />

				<div className="mb-5 flex items-center justify-between">
					{hasUnread ? (
						<button className={`rounded text-sm font-bold text-[#5420A8] hover:underline ${focus}`} onClick={() => setItems((l) => l.map((n) => ({ ...n, read: true })))}>Mark all read</button>
					) : <span className="w-11" />}
				</div>

				<p className="mb-5 mt-0 text-sm text-[#777080]">Updates about your sellers, sales, and connector account.</p>
				<div className="flex animate-[kdIn_.45s_cubic-bezier(.2,.8,.2,1)] flex-col gap-2.5 motion-reduce:animate-none">
					{loading && [0, 1, 2].map((i) => (
						<div key={i} className="h-[70px] animate-[kdShimmer_1.2s_infinite] rounded-2xl bg-[linear-gradient(90deg,#ece9ee_25%,#f7f5f9_50%,#ece9ee_75%)] bg-[length:200%_100%] motion-reduce:animate-none" />
					))}

					{!loading && items.length === 0 && (
						<div className="rounded-[20px] border-[1.5px] border-dashed border-[#ebe7ec] px-3 py-8 text-center text-[#777080]">
							You're all caught up. New sales and seller sign-ups will show here.<br />
							<button className={`mt-3 rounded-xl bg-[#5420A8] px-[18px] py-2.5 text-sm font-bold text-white active:scale-95 ${focus}`} onClick={() => router.push("/dashboard")}>Back to dashboard</button>
						</div>
					)}

					{items.map((n, i) => (
						<button key={n.id} style={{ animationDelay: `${i * 50}ms` }}
							onClick={() => setItems((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)))}
							className={`flex w-full animate-[kdIn_.45s_both] items-center gap-3 rounded-2xl border border-[#ebe7ec] bg-white px-3.5 py-3 text-left transition active:scale-[.99] motion-reduce:animate-none ${focus} ${n.read ? "opacity-65" : ""}`}>
							<span className={`grid h-[42px] w-[42px] flex-none place-items-center rounded-[14px] font-bold ${n.read ? "bg-[#f1ecfa] text-[#777080]" : "bg-[#fbe7dd] text-[#a55d3e]"}`}>{n.read ? "✓" : "●"}</span>
							<span className="min-w-0 flex-1">
								<strong className="block truncate">{n.title}</strong>
								<small className="text-[#777080]">{n.body}</small>
							</span>
							<small className="text-xs text-[#777080]">{timeAgo(n.createdAt)}</small>
						</button>
					))}
				</div>
			</section>
			</div>
		</main>
	);
}
