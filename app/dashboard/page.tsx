"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getApiBaseUrl } from "../../lib/auth-config";
import { getSellerAppUrl } from "../../lib/seller-app-url";

type DashboardStats = {
	availableBalance: number;
	totalEarnings: number;
	pending: number;
	minimumWithdrawalAmount: number;
	sellersRecruited: number;
	activeSellers: number;
	totalReferrals: number;
	linkClicks: number;
	totalNetworkSales: number;
};

type RecruitedSeller = {
	id: string;
	businessName: string;
	ownerName: string;
	joinedAt: string;
	totalSales: number;
	totalEarningsForConnector: number;
	status: string;
	isLinkVisitor?: boolean;
};

const emptyStats: DashboardStats = {
	availableBalance: 0,
	totalEarnings: 0,
	pending: 0,
	minimumWithdrawalAmount: 100,
	sellersRecruited: 0,
	activeSellers: 0,
	totalReferrals: 0,
	linkClicks: 0,
	totalNetworkSales: 0,
};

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
	const router = useRouter();
	const [tab, setTab] = useState("Home");
	const [period, setPeriod] = useState("Week");
	const [modal, setModal] = useState<string | null>(null);
	const [name, setName] = useState("Koombo Connector");
	const [stats, setStats] = useState<DashboardStats>(emptyStats);
	const [recruitedSellers, setRecruitedSellers] = useState<RecruitedSeller[]>([]);
	const [referralCode, setReferralCode] = useState("");
	const [dataLoading, setDataLoading] = useState(true);

	useEffect(() => {
		const restoreSession = async () => {
			const token = localStorage.getItem("connector_token");
			if (!token) {
				location.replace("/signin");
				return;
			}
			try {
				const response = await fetch(`${getApiBaseUrl()}/api/connectors/auth/me`, {
					credentials: "include",
					headers: token ? { Authorization: `Bearer ${token}` } : undefined,
				});
				if (!response.ok) {
					const cached = JSON.parse(localStorage.getItem("koombo_connector_session") || "{}");
					if (cached.name) setName(cached.name.split(" ")[0]);
					return;
				}
				const data = await response.json().catch(() => null);
				const profile = data?.connector || data?.profile || data?.user;
				if (profile?.status && profile.status !== "active") return;
				const fullName = profile?.fullName || profile?.name || "Koombo Connector";
				setName(fullName.split(" ")[0]);
				const connectorId = profile?.id || profile?._id;
				if (connectorId) localStorage.setItem("connector_id", String(connectorId));
				setReferralCode(profile?.referralCode || "");
				localStorage.setItem("koombo_connector_session", JSON.stringify({
					name: fullName,
					email: profile?.email || "",
					connectorId,
					mobileMoneyNumber: profile?.mobileMoneyNumber || "",
					mobileMoneyNetwork: profile?.mobileMoneyNetwork || "",
					referralCode: profile?.referralCode || "",
				}));

				if (connectorId) {
					const headers = { Authorization: `Bearer ${token}` };
					const [statsResponse, sellersResponse] = await Promise.all([
						fetch(`${getApiBaseUrl()}/api/connectors/${encodeURIComponent(String(connectorId))}/stats`, { credentials: "include", headers }),
						fetch(`${getApiBaseUrl()}/api/connectors/${encodeURIComponent(String(connectorId))}/recruited-sellers`, { credentials: "include", headers }),
					]);
					if (statsResponse.ok) {
						const statsData = await statsResponse.json().catch(() => null);
						if (statsData?.stats) setStats({ ...emptyStats, ...statsData.stats });
					}
					if (sellersResponse.ok) {
						const sellersData = await sellersResponse.json().catch(() => null);
						setRecruitedSellers(Array.isArray(sellersData?.sellers) ? sellersData.sellers : []);
					}
				}
				setDataLoading(false);
			} catch {
				const session = JSON.parse(localStorage.getItem("koombo_connector_session") || "{}");
				if (session.name) setName(session.name.split(" ")[0]);
			}
		};
		void restoreSession();
	}, []);

	useEffect(() => {
		const code = new URLSearchParams(window.location.search).get("referredByCode");
		if (code) {
			setModal("Referral code applied! You can now sign up sellers.");
			setReferralCode(code);
			navigator.clipboard?.writeText(
				`${window.location.origin}/signup?referredByCode=${encodeURIComponent(code)}`
			);
		}
	}, []);

	useEffect(() => {
		const requestedTab = new URLSearchParams(window.location.search).get("tab");
		if (["Home", "Links", "Sellers", "Earnings"].includes(requestedTab || "")) {
			setTab(requestedTab as string);
		}
	}, []);

	function getSellerInviteLink() {
		if (!referralCode) return "";
		const sellerPath = getSellerAppUrl(`/seller/setup?ref=${encodeURIComponent(referralCode)}`);
		if (sellerPath.startsWith("http")) return sellerPath;
		return typeof window === "undefined" ? sellerPath : `${window.location.origin}${sellerPath}`;
	}

	function copyLink() {
		const link = getSellerInviteLink();
		if (!link) {
			setModal("Your referral code is still loading.");
			return;
		}
		void navigator.clipboard?.writeText(link);
		setModal("Seller invite link copied!");
	}

	function money(value: number) {
		return `GH₵ ${Number(value || 0).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
	}

	function initials(value: string) {
		return value.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "KO";
	}

	function navigateDashboardTab(item: string) {
		if (item === "Home") {
			router.push("/dashboard");
			setTab("Home");
			return;
		}
		if (item === "Links") {
			router.push("/invite-sellers");
			return;
		}
		router.push(`/dashboard?tab=${encodeURIComponent(item)}`);
		setTab(item);
	}

	return (
		<main className="dashboard-page">
			<aside className="desktop-side">
				<div className="side-brand">
					<img src="/logo.png" alt="Koombo" />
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
							onClick={() => navigateDashboardTab(item)}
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
							await fetch(`${getApiBaseUrl()}/api/connectors/auth/logout`, {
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
							onClick={() => router.push("/notifications")}
						>
							<Icon name="bell" />
							<span />
						</button>
						<button className="avatar-button" aria-label="Profile" onClick={() => router.push("/profile")}>
							{initials(name)}
						</button>
					</div>
				</header>

				{tab === "Home" && (
					<div className="dashboard-content">
						<section className="balance-card" role="link" tabIndex={0} onClick={() => router.push("/withdraw")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") router.push("/withdraw"); }}>
							<div className="balance-top">
								<div>
									<span>Available balance</span>
									<strong>{money(stats.availableBalance)}</strong>
								</div>
								<button onClick={() => router.push("/withdraw")}>Withdraw</button>
							</div>
							<div className="balance-bottom">
								<div>
									<span>This month</span>
									<b>{money(stats.totalEarnings)}</b>
								</div>
							</div>
						</section>

						<section className="quick-section">
							<div className="section-heading">
								<h2>Quick actions</h2>
							</div>
							<div className="quick-actions">
								<button onClick={() => router.push("/invite-sellers")}>
									<span className="action-icon lavender">
										<Icon name="userplus" />
									</span>
									<b>Invite sellers</b>
								</button>
								<button className="create-link-disabled" disabled aria-disabled="true">
									<span className="action-icon peach">
										<Icon name="share" />
									</span>
									<b>Share products</b>
								</button>
								<button className="create-link-disabled" disabled aria-disabled="true">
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
										<strong>{money(stats.totalEarnings)}</strong>
									</div>
								</div>
								<div className="chart" aria-label={`${period} earnings chart`}>
									<div className="gridlines">
										<i />
										<i />
										<i />
										<i />
									</div>
									<div className="bar-wrap">
										<div className="bar active" style={{ height: stats.totalEarnings > 0 ? "100%" : "4px" }} />
										<span>Earnings</span>
									</div>
								</div>
							</div>
						</section>

						<section className="stats-row">
							<div>
								<span>Invitations</span>
								<strong>{stats.totalReferrals}</strong>
							</div>
							<div>
								<span>Active sellers</span>
								<strong>{stats.activeSellers}</strong>
								<small>{stats.sellersRecruited} recruited in total</small>
							</div>
							<div>
								<span>Sales</span>
								<strong>{stats.totalNetworkSales}</strong>
								<small>Network sales value</small>
							</div>
						</section>

						<section className="recent-section">
							<div className="section-heading">
								<h2>Recent sales</h2>
								<button onClick={() => navigateDashboardTab("Sellers")}>View all</button>
							</div>
							<div className="sales-list">
								{recruitedSellers.slice(0, 3).map((seller) => (
									<article key={seller.id}>
										<div className="seller-avatar lavender">{initials(seller.ownerName || seller.businessName)}</div>
										<div className="seller-info">
											<strong>{seller.businessName || seller.ownerName || "Koombo seller"}</strong>
											<span>{seller.ownerName || "Seller"} · {seller.status}</span>
										</div>
										<b>{money(seller.totalEarningsForConnector)}</b>
									</article>
								))}
								{recruitedSellers.length === 0 && <p className="section-lead">No recruited sellers yet.</p>}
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
								<p className="section-lead">Your active sharing links</p>
								<div className="simple-list">
									<article>
										<b>{referralCode ? `Referral ${referralCode}` : "Referral link"}</b>
										<span>{stats.linkClicks} link visits</span>
										<button onClick={copyLink}>Copy</button>
									</article>
								</div>
							</>
						)}
						<p className="section-lead">
							{tab === "Sellers" ? "People growing with you." : "A clear view of your performance."}
						</p>
						{tab === "Sellers" && (
							<div className="sales-list panel-list">
								{recruitedSellers.map((seller) => (
									<article key={seller.id}>
										<div className="seller-avatar lavender">{initials(seller.ownerName || seller.businessName)}</div>
										<div className="seller-info">
											<strong>{seller.businessName || seller.ownerName || "Koombo seller"}</strong>
											<span>{seller.ownerName || "Seller"} · {seller.status}</span>
										</div>
										<b>{money(seller.totalEarningsForConnector)}</b>
									</article>
								))}
							</div>
						)}
						{tab === "Earnings" && (
							<section className="earnings-card panel-card">
								<div className="earnings-summary">
									<div>
										<span>Total earnings</span>
										<strong>{money(stats.totalEarnings)}</strong>
									</div>
								</div>
								<div className="chart">
									<div className="gridlines">
										<i />
										<i />
										<i />
										<i />
									</div>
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
							onClick={() => navigateDashboardTab(item)}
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
