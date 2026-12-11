"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getApiBaseUrl } from "../../lib/auth-config";

type ConnectorProfile = {
	name?: string;
	email?: string;
	mobileMoneyNumber?: string;
	mobileMoneyNetwork?: string;
	referralCode?: string;
};

export default function ProfilePage() {
	const router = useRouter();
	const [profile, setProfile] = useState<ConnectorProfile>({});
	const [loading, setLoading] = useState(true);

	async function signOut() {
		try {
			const token = localStorage.getItem("connector_token");
			await fetch(`${getApiBaseUrl()}/api/connectors/auth/logout`, {
				method: "POST",
				credentials: "include",
				headers: token ? { Authorization: `Bearer ${token}` } : undefined,
			});
		} finally {
			localStorage.removeItem("koombo_connector_session");
			localStorage.removeItem("connector_token");
			localStorage.removeItem("connector_id");
			location.replace("/signin");
		}
	}

	useEffect(() => {
		const token = localStorage.getItem("connector_token");
		if (!token) {
			location.replace("/signin");
			return;
		}

		const saved = JSON.parse(localStorage.getItem("koombo_connector_session") || "{}");
		setProfile({
			name: saved.name || "Koombo Connector",
			email: saved.email || "",
			mobileMoneyNumber: saved.mobileMoneyNumber || "",
			mobileMoneyNetwork: saved.mobileMoneyNetwork || "",
			referralCode: saved.referralCode || "",
		});

		void fetch(`${getApiBaseUrl()}/api/connectors/auth/me`, {
			credentials: "include",
			headers: { Authorization: `Bearer ${token}` },
		}).then(async (response) => {
			if (!response.ok) return;
			const data = await response.json().catch(() => null);
			const live = data?.connector || data?.profile || data?.user;
			if (!live) return;
			setProfile({
				name: live.fullName || live.name || "Koombo Connector",
				email: live.email || "",
				mobileMoneyNumber: live.mobileMoneyNumber || "",
				mobileMoneyNetwork: live.mobileMoneyNetwork || "",
				referralCode: live.referralCode || "",
			});
		}).catch(() => undefined).finally(() => setLoading(false));
	}, []);

	return (
		<main className="dashboard-page min-h-dvh bg-[#f5f3ee] font-['DM_Sans',system-ui,sans-serif] text-[#1d1727]">
			<aside className="desktop-side">
				<div className="side-brand"><img src="/logo.png" alt="Koombo" /><div><strong>Koombo</strong><small>CONNECTOR</small></div></div>
				<nav>{[["Home", "/dashboard"], ["Notifications", "/notifications"], ["Profile", "/profile"]].map(([label, href]) => <button key={href} className={href === "/profile" ? "active" : ""} onClick={() => router.push(href)}>{label}</button>)}</nav>
				<button className="signout" onClick={signOut}>Sign out</button>
			</aside>
			<div className="dashboard-shell">
				<header className="dashboard-header"><div><p>Good to see you</p><h1>{profile.name?.split(" ")[0] || "Connector"}</h1></div><button onClick={() => router.push("/notifications")} aria-label="Notifications" className="notification"><svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg></button></header>
			<section className="section-view animate-[kdIn_.45s_cubic-bezier(.2,.8,.2,1)_both] motion-reduce:animate-none">
				<header className="mb-7 flex items-center gap-4">
					<button onClick={() => router.push("/dashboard")} aria-label="Back to dashboard" className="grid h-11 w-11 flex-none place-items-center rounded-2xl border border-[#ebe7ec] bg-white text-xl font-bold text-[#5420A8] transition hover:bg-[#f1ecfa] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5420A8]">←</button>
					<div><p className="m-0 text-sm font-semibold uppercase tracking-widest text-[#5420A8]">Account</p><h1 className="m-0 font-['Manrope',sans-serif] text-3xl font-bold tracking-tight">Your profile</h1></div>
				</header>
				{loading && <div className="mb-4 h-20 animate-[kdShimmer_1.2s_infinite] rounded-3xl bg-[linear-gradient(90deg,#ece9ee_25%,#f7f5f9_50%,#ece9ee_75%)] bg-[length:200%_100%] motion-reduce:animate-none" />}
				<div className="overflow-hidden rounded-3xl border border-[#ebe7ec] bg-white shadow-[0_12px_35px_rgba(29,23,39,0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_45px_rgba(84,32,168,0.10)]">
					<div className="flex items-center gap-4 border-b border-[#f0edf2] p-6">
						<div className="grid h-14 w-14 place-items-center rounded-full bg-[#ede5ff] font-bold text-[#5420A8]">{(profile.name || "KO").split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</div>
						<div><h2 className="m-0 text-lg font-bold">{profile.name || "Koombo Connector"}</h2><p className="m-0 text-sm text-[#777080]">Connector account</p></div>
					</div>
					<dl className="divide-y divide-[#f0edf2] px-6">
						{[["Full name", profile.name], ["Email", profile.email], ["Mobile money number", profile.mobileMoneyNumber], ["Mobile money network", profile.mobileMoneyNetwork], ["Referral code", profile.referralCode]].map(([label, value]) => (
							<div key={label} className="flex flex-col gap-1 py-4 transition-colors duration-200 hover:bg-[#faf8fd] sm:flex-row sm:justify-between"><dt className="text-sm font-medium text-[#777080]">{label}</dt><dd className="m-0 text-base font-bold text-[#1d1727]">{value || "Not provided"}</dd></div>
						))}
					</dl>
				</div>
				<button type="button" onClick={signOut} className="profile-signout">Sign out</button>
			</section></div>
		</main>
	);
}
