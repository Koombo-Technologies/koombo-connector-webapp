"use client";

import { useEffect, useState } from "react";

const sellers = [
	{ name: "Akosua Mensah", city: "Accra", sales: "GH₵ 428.00", status: "New", initials: "AM", tone: "rose" },
	{ name: "Nana Boateng", city: "Kumasi", sales: "GH₵ 315.50", status: "Active", initials: "NB", tone: "gold" },
	{ name: "Esi Tawiah", city: "Cape Coast", sales: "GH₵ 284.00", status: "Active", initials: "ET", tone: "blue" },
];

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
	const [name, setName] = useState("Ama");

	useEffect(() => {
		const restoreSession = async () => {
			const token = localStorage.getItem("connector_token");
			try {
				const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE || "https://koombo-back.onrender.com"}/api/connectors/auth/me`, {
					credentials: "include",
					headers: token ? { Authorization: `Bearer ${token}` } : undefined,
				});
				if (!response.ok) {
					location.href = "/signin";
					return;
				}
				const data = await response.json().catch(() => null);
				const profile = data?.connector || data?.profile || data?.user;
				if (profile?.status && profile.status !== "active") {
					location.href = "/signin";
					return;
				}
				const fullName = profile?.fullName || profile?.name || "Koombo Connector";
				setName(fullName.split(" ")[0]);
				const connectorId = profile?.id || profile?._id;
				if (connectorId) localStorage.setItem("connector_id", String(connectorId));
				localStorage.setItem("koombo_connector_session", JSON.stringify({ name: fullName, email: profile?.email || "", connectorId }));
			} catch {
				const session = JSON.parse(localStorage.getItem("koombo_connector_session") || "{}");
				if (!session.connectorId || !token) location.href = "/signin";
				else if (session.name) setName(session.name.split(" ")[0]);
			}
		};
		void restoreSession();
	}, []);

	function copyLink() {
		navigator.clipboard?.writeText("https://koombo.com/join/ama");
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
							AM
						</button>
					</div>
				</header>

				{tab === "Home" && (
					<div className="dashboard-content">
						<section className="balance-card">
							<div className="balance-top">
								<div>
									<span>Available balance</span>
									<strong>GH₵ 1,284.50</strong>
								</div>
								<button onClick={() => setModal("Withdrawal request started")}>Withdraw</button>
							</div>
							<div className="balance-bottom">
								<div>
									<span>This month</span>
									<b>GH₵ 542.80</b>
								</div>
								<div className="growth">
									<span>↗</span> +18.2%
								</div>
							</div>
						</section>

						<section className="quick-section">
							<div className="section-heading">
								<h2>Quick actions</h2>
							</div>
							<div className="quick-actions">
								<button onClick={() => setModal("Invite a seller — share a signup code")}>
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
										<strong>GH₵ 542.80</strong>
									</div>
									<b>+18.2%</b>
								</div>
								<div className="chart" aria-label={`${period} earnings chart`}>
									<div className="gridlines">
										<i />
										<i />
										<i />
										<i />
									</div>
									{[42, 56, 48, 72, 63, 88, 78].map((height, i) => (
										<div className="bar-wrap" key={i}>
											<div className={i === 5 ? "bar active" : "bar"} style={{ height: `${height}%` }} />
											<span>{["M", "T", "W", "T", "F", "S", "S"][i]}</span>
										</div>
									))}
								</div>
							</div>
						</section>

						<section className="stats-row">
							<div>
								<span>Invitations</span>
								<strong>24</strong>
								<small>
									<b>+6</b> this month
								</small>
							</div>
							<div>
								<span>Active sellers</span>
								<strong>8</strong>
								<small>
									<b>+2</b> this month
								</small>
							</div>
							<div>
								<span>Sales</span>
								<strong>47</strong>
								<small>
									<b>+12</b> this month
								</small>
							</div>
						</section>

						<section className="recent-section">
							<div className="section-heading">
								<h2>Recent sales</h2>
								<button onClick={() => setTab("Sellers")}>View all</button>
							</div>
							<div className="sales-list">
								{sellers.map((seller) => (
									<article key={seller.name}>
										<div className={`seller-avatar ${seller.tone}`}>{seller.initials}</div>
										<div className="seller-info">
											<strong>{seller.name}</strong>
											<span>
												{seller.city} · {seller.status}
											</span>
										</div>
										<b>{seller.sales}</b>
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
								<p className="section-lead">Your active sharing links</p>
								<div className="simple-list">
									<article>
										<b>Summer essentials</b>
										<span>128 views · 14 sales</span>
										<button onClick={copyLink}>Copy</button>
									</article>
									<article>
										<b>Kitchen deals</b>
										<span>64 views · 6 sales</span>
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
								{sellers.map((s) => (
									<article key={s.name}>
										<div className={`seller-avatar ${s.tone}`}>{s.initials}</div>
										<div className="seller-info">
											<strong>{s.name}</strong>
											<span>{s.city}</span>
										</div>
										<b>{s.sales}</b>
									</article>
								))}
							</div>
						)}
						{tab === "Earnings" && (
							<section className="earnings-card panel-card">
								<div className="earnings-summary">
									<div>
										<span>Total earnings</span>
										<strong>GH₵ 542.80</strong>
									</div>
									<b>+18.2%</b>
								</div>
								<div className="chart">
									<div className="gridlines">
										<i />
										<i />
										<i />
										<i />
									</div>
									{[42, 56, 48, 72, 63, 88, 78].map((h, i) => (
										<div className="bar-wrap" key={i}>
											<div className="bar" style={{ height: `${h}%` }} />
										</div>
									))}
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
