"use client";

import { useEffect, useState } from "react";
import { getApiBaseUrl } from "../../lib/auth-config";
import { getSellerAppUrl } from "../../lib/seller-app-url";

type SellerRow = {
	id: string;
	businessName?: string;
	ownerName?: string;
	joinedAt?: string;
	totalSales: number;
	totalEarningsForConnector: number;
	status: string;
	isLinkVisitor?: boolean;
};

type Stats = {
	totalEarnings: number;
	pending: number;
	availableBalance: number;
	minimumWithdrawalAmount: number;
	sellersRecruited: number;
	activeSellers: number;
	linkClicks: number;
	totalNetworkSales: number;
	totalReferrals: number;
};

type EarningsPoint = { date: string; amount: number };

const money = (value: number) => value.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Icon({ name }: { name: string }) {
	const paths: Record<string, React.ReactNode> = {
		home: (
			<>
				<path d="M3 11.5 12 4l9 7.5" />
				<path d="M5.5 10v9.5h13V10M9.5 19.5v-6h5v6" />
			</>
		),
		link: (
			<>
				<path d="M10 13.5 13.5 10" />
				<path d="M7.5 16.5l-1 1a3.54 3.54 0 0 1-5-5l4-4a3.54 3.54 0 0 1 5 0" />
				<path d="m16.5 7.5 1-1a3.54 3.54 0 0 1 5 5l-4 4a3.54 3.54 0 0 1-5 0" />
			</>
		),
		users: (
			<>
				<path d="M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
				<circle cx="9" cy="7" r="4" />
				<path d="M22 20v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
			</>
		),
		chart: (
			<>
				<path d="M3 3v18h18" />
				<path d="m7 16 4-4 3 2 5-7" />
			</>
		),
		bell: (
			<>
				<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
				<path d="M10 21h4" />
			</>
		),
		plus: (
			<>
				<path d="M12 5v14M5 12h14" />
			</>
		),
		share: (
			<>
				<circle cx="18" cy="5" r="2.5" />
				<circle cx="6" cy="12" r="2.5" />
				<circle cx="18" cy="19" r="2.5" />
				<path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" />
			</>
		),
		userplus: (
			<>
				<path d="M15 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
				<circle cx="8" cy="7" r="4" />
				<path d="M19 8v6M16 11h6" />
			</>
		),
	};
	return (
		<svg
			className="icon"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.8"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			{paths[name]}
		</svg>
	);
}

export default function DashboardPage() {
	const [tab, setTab] = useState("Home");
	const [period, setPeriod] = useState("Week");
	const [modal, setModal] = useState<string | null>(null);
	const [name, setName] = useState("Connector");
	const [avatar, setAvatar] = useState("CN");
	const [sellers, setSellers] = useState<SellerRow[]>([]);
	const [stats, setStats] = useState<Stats | null>(null);
	const [earnings, setEarnings] = useState<EarningsPoint[]>([]);
	const [inviteLink, setInviteLink] = useState("");
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const restoreSession = async () => {
			const token = localStorage.getItem("connector_token");
			if (!token) { location.href = "/signin"; return; }
			try {
				const response = await fetch(`${getApiBaseUrl()}/api/connectors/auth/me`, {
					credentials: "include",
					headers: { Authorization: `Bearer ${token}` },
				});
				if (!response.ok) { location.href = "/signin"; return; }
				const data = await response.json().catch(() => null);
				const profile = data?.connector || data?.profile || data?.user;
				if (profile?.status && profile.status !== "active") { location.href = "/signin"; return; }
				const fullName = profile?.fullName || profile?.name || "Koombo Connector";
				setName(fullName.split(" ")[0]);
				setAvatar(fullName.split(" ").map((part: string) => part[0]).join("").slice(0, 2).toUpperCase() || "CN");
				const connectorId = profile?.id || profile?._id;
				if (connectorId) localStorage.setItem("connector_id", String(connectorId));
				localStorage.setItem("koombo_connector_session", JSON.stringify({ name: fullName, email: profile?.email || "", connectorId }));
				if (profile?.referralCode) {
					const sellerUrl = getSellerAppUrl(`/seller/setup?ref=${encodeURIComponent(profile.referralCode)}`);
					const link = sellerUrl.startsWith("http") ? sellerUrl : `${window.location.origin}${sellerUrl}`;
					setInviteLink(link);
					localStorage.setItem("koombo_connector_referral_link", link);
				}
			} catch {
				location.href = "/signin";
			}
		};
		void restoreSession();
	}, []);

	useEffect(() => {
		const fetchData = async () => {
			const token = localStorage.getItem("connector_token");
			const connectorId = localStorage.getItem("connector_id");
			if (!token || !connectorId) return;
			setLoading(true);
			const headers = { Authorization: `Bearer ${token}` };
			const range = period === "Week" ? "7d" : period === "Month" ? "30d" : "365d";
			try {
				const [sellersResponse, statsResponse, analyticsResponse] = await Promise.all([
					fetch(`${getApiBaseUrl()}/api/connectors/${connectorId}/recruited-sellers`, { headers }),
					fetch(`${getApiBaseUrl()}/api/connectors/${connectorId}/stats`, { headers }),
					fetch(`${getApiBaseUrl()}/api/connectors/${connectorId}/analytics?range=${range}`, { headers }),
				]);
				const [sellersData, statsData, analyticsData] = await Promise.all([
					sellersResponse.json().catch(() => null),
					statsResponse.json().catch(() => null),
					analyticsResponse.json().catch(() => null),
				]);
				if (sellersData?.success) setSellers(sellersData.sellers || []);
				if (statsData?.success) setStats(statsData.stats);
				if (analyticsData?.success) setEarnings(analyticsData.data?.earningsByDate || []);
			} catch (error) {
				console.error("Unable to load connector dashboard:", error);
			} finally {
				setLoading(false);
			}
		};
		void fetchData();
	}, [period]);

	function copyLink() {
		if (!inviteLink) { setModal("Create or open an invite link first"); return; }
		void navigator.clipboard?.writeText(inviteLink);
		setModal("Invite link copied!");
	}

	return (
		<main className="dashboard-page">
			<aside className="desktop-side">
				<div className="side-brand">
					<span className="brand-mark">K</span>
					<div>
						<strong>Koombo</strong>
						<small>CONNECTOR</small>
					</div>
				</div>
				<nav>
					{["Home", "Links", "Sellers", "Earnings"].map((item) => (
						<button
							key={item}
							className={tab === item ? "active" : ""}
							onClick={() => setTab(item)}
						>
							<Icon
								name={
									item === "Home"
										? "home"
										: item === "Links"
										? "link"
										: item === "Sellers"
										? "users"
										: "chart"
								}
							/>
							{item}
						</button>
					))}
				</nav>
				<button
					className="signout"
					onClick={async () => {
						try {
							await fetch(`${process.env.NEXT_PUBLIC_API_BASE || "https://koombo-back.onrender.com"}/api/connectors/auth/logout`, {
								method: "POST",
								credentials: "include",
							});
						} finally {
							localStorage.removeItem("koombo_connector_session");
							localStorage.removeItem("connector_token");
							localStorage.removeItem("connector_id");
							location.href = "/signin";
						}
					}}
				>
					Sign out
				</button>
			</aside>

			<section className="dashboard-shell">
				<header className="dashboard-header">
					<div>
						<p>Good morning,</p>
						<h1>{name}</h1>
					</div>
					<div className="header-actions">
						<button
							className="notification"
							aria-label="Notifications"
							onClick={() => setModal("You're all caught up!")}
						>
							<Icon name="bell" />
							<span />
						</button>
						<button className="avatar-button" aria-label="Profile">
							{avatar}
						</button>
					</div>
				</header>

				{tab === "Home" && (
					<div className="dashboard-content">
						<section className="balance-card">
							<div className="balance-top">
								<div>
									<span>Available balance</span>
									<strong>GH₵ {stats?.availableBalance ? money(stats.availableBalance) : "0.00"}</strong>
								</div>
								<button onClick={() => { location.href = "/withdraw"; }}>Withdraw</button>
							</div>
							<div className="balance-bottom">
								<div>
									<span>This month</span>
									<b>GH₵ {stats?.totalEarnings ? money(stats.totalEarnings) : "0.00"}</b>
								</div>
								<div className="growth">
									<span>•</span> Live
								</div>
							</div>
						</section>

						<section className="quick-section">
							<div className="section-heading">
								<h2>Quick actions</h2>
							</div>
							<div className="quick-actions">
								<button onClick={() => { location.href = "/invite-sellers"; }}>
									<span className="action-icon lavender">
										<Icon name="userplus" />
									</span>
									<b>Invite sellers</b>
								</button>
								<button onClick={() => setModal("Product picker opened")}>
									<span className="action-icon peach">
										<Icon name="share" />
									</span>
									<b>Share products</b>
								</button>
								<button onClick={copyLink}>
									<span className="action-icon mint">
										<Icon name="link" />
									</span>
									<b>Create link</b>
								</button>
							</div>
						</section>

						<section className="earnings-section">
							<div className="section-heading">
								<h2>Earnings</h2>
								<div className="period-picker">
									{["Week", "Month", "Year"].map((p) => (
										<button
											key={p}
											className={period === p ? "active" : ""}
											onClick={() => setPeriod(p)}
										>
											{p}
										</button>
									))}
								</div>
							</div>
							<div className="earnings-card">
								<div className="earnings-summary">
									<div>
										<span>Total earnings</span>
										<strong>GH₵ {stats?.totalEarnings ? money(stats.totalEarnings) : "0.00"}</strong>
									</div>
									<b>{earnings.reduce((sum, point) => sum + point.amount, 0) > 0 ? "Live" : "No earnings yet"}</b>
								</div>
								<div className="earnings-chart">
									{earnings.map((point, i) => {
										const max = Math.max(...earnings.map((item) => item.amount), 1);
										const height = Math.max(4, (point.amount / max) * 100);
										return <div className="bar-wrap" key={point.date}>
											<div className={i === earnings.length - 1 ? "bar active" : "bar"} style={{ height: `${height}%` }} />
											<span>{new Date(`${point.date}T00:00:00`).toLocaleDateString("en-GH", { weekday: "narrow" })}</span>
										</div>;
									})}
								</div>
							</div>
						</section>

						<section className="stats-row">
							<div>
								<span>Invitations</span>
								<strong>{stats?.totalReferrals || 0}</strong>
								<small>{stats?.linkClicks || 0} link clicks</small>
							</div>
							<div>
								<span>Active sellers</span>
								<strong>{stats?.activeSellers || 0}</strong>
								<small>{stats?.sellersRecruited || 0} recruited</small>
							</div>
							<div>
								<span>Network sales</span>
								<strong>GH₵ {money(stats?.totalNetworkSales || 0)}</strong>
								<small>Sold item value</small>
							</div>
						</section>

						<section className="recent-section">
							<div className="section-heading">
								<h2>Recent sales</h2>
								<button onClick={() => setTab("Sellers")}>View all</button>
							</div>
							<div className="sales-list">
								{loading && sellers.length === 0 && <p className="section-lead">Loading your network…</p>}
								{!loading && sellers.length === 0 && <p className="section-lead">No sellers or link visits yet.</p>}
								{sellers.map((seller) => (
									<article key={seller.id}>
										<div className={`seller-avatar ${seller.status === "Active" ? "green" : "red"}`}>{seller.ownerName?.charAt(0)}</div>
										<div className="seller-info">
											<strong>{seller.ownerName}</strong>
											<span>
												{seller.businessName} · {seller.status}
											</span>
										</div>
										<b>GH₵ {money(seller.totalEarningsForConnector)}</b>
									</article>
								))}
							</div>
						</section>
					</div>
				)}

				{tab !== "Home" && (
					<div className="section-view">
						<span className="auth-kicker">KOOMBO CONNECTOR</span>
						<h1>{tab}</h1>
						{tab === "Links" && (
							<>
								<p className="section-lead">Your active sharing link</p>
								<div className="simple-list">
									<article>
										<b>{inviteLink ? "Seller invite link" : "Invite link not available"}</b>
										<span>{stats?.linkClicks || 0} link clicks · {stats?.totalReferrals || 0} referrals</span>
										<button onClick={copyLink} disabled={!inviteLink}>Copy</button>
									</article>
								</div>
							</>
						)}
						<p className="section-lead">
							{tab === "Sellers" ? "People growing with you." : "A clear view of your performance."}
						</p>
						{tab === "Sellers" && (
							<div className="sales-list panel-list">
								{sellers.map((s) => (
									<article key={s.id}>
										<div className={`seller-avatar ${s.status === "Active" ? "green" : "red"}`}>{s.ownerName?.charAt(0)}</div>
										<div className="seller-info">
											<strong>{s.ownerName}</strong>
											<span>{s.businessName}</span>
										</div>
										<b>GH₵ {money(s.totalEarningsForConnector)}</b>
									</article>
								))}
							</div>
						)}
						{tab === "Earnings" && (
							<section className="earnings-card panel-card">
								<div className="earnings-summary">
									<div>
										<span>Total earnings</span>
										<strong>GH₵ {stats?.totalEarnings ? money(stats.totalEarnings) : "0.00"}</strong>
									</div>
									<b>{earnings.reduce((sum, point) => sum + point.amount, 0) > 0 ? "Live" : "No earnings yet"}</b>
								</div>
							</section>
						)}
					</div>
				)}

				<nav className="bottom-nav" aria-label="Main navigation">
					{["Home", "Links", "Sellers", "Earnings"].map((item) => (
						<button
							key={item}
							className={tab === item ? "active" : ""}
							onClick={() => setTab(item)}
						>
							<Icon
								name={
									item === "Home"
										? "home"
										: item === "Links"
										? "link"
										: item === "Sellers"
										? "users"
										: "chart"
								}
							/>
							<span>{item}</span>
						</button>
					))}
				</nav>
			</section>

			{modal && (
				<div
					className="modal-backdrop"
					role="dialog"
					aria-modal="true"
					onClick={() => setModal(null)}
				>
					<div className="toast-modal" onClick={(e) => e.stopPropagation()}>
						<span className="modal-check">✓</span>
						<strong>{modal}</strong>
						<button onClick={() => setModal(null)}>Done</button>
					</div>
				</div>
			)}
		</main>
	);
}
