"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import GoogleButton from "../components/GoogleButton";
import { getApiBaseUrl } from "../../lib/auth-config";
import { saveConnectorSession } from "../../lib/connector-session";

type AuthResponse = {
  token?: string;
  id?: string;
  connector?: { _id?: string; id?: string; fullName?: string; name?: string; email?: string; mobileMoneyNumber?: string; mobileMoneyNetwork?: string };
  user?: { id?: string; _id?: string; name?: string; fullName?: string; email?: string };
  profile?: { id?: string; _id?: string; name?: string; fullName?: string; email?: string };
  error?: string;
  message?: string;
};

export default function SignInPage() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submissionLock = useRef(false);

  function finishSignIn(data: AuthResponse) {
    const profile = data.user || data.profile || data.connector;
    const connectorId = data.connector?._id || profile?.id || profile?._id || data.id;
    if (!data.token || !connectorId) throw new Error("Sign-in succeeded, but the server did not return a connector account.");
    const connectorProfile = {
      id: String(connectorId),
      fullName: data.connector?.fullName || profile?.fullName || profile?.name || "Koombo Connector",
      email: data.connector?.email || profile?.email || "",
      mobileMoneyNumber: (profile as any)?.mobileMoneyNumber,
      mobileMoneyNetwork: (profile as any)?.mobileMoneyNetwork,
    };
    if (!saveConnectorSession(connectorProfile, data.token)) throw new Error("Unable to save the connector session.");
    router.replace("/dashboard");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionLock.current) return;
    submissionLock.current = true;
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("password") || "");
    if (!email || !password) {
      submissionLock.current = false;
      setLoading(false);
      setError("Enter your email address and password.");
      return;
    }
    try {
      const response = await fetch(`${getApiBaseUrl()}/api/connectors/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data: AuthResponse | null = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || data?.message || `Sign-in failed (${response.status})`);
      if (!data) throw new Error("The server returned an invalid sign-in response.");
      finishSignIn(data);
    } catch (cause) {
      submissionLock.current = false;
      setLoading(false);
      setError(cause instanceof Error ? cause.message : "Unable to sign in. Please try again.");
    }
  }

  async function handleGoogleCredential(idToken: string) {
    if (submissionLock.current || loading) return;
    submissionLock.current = true;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${getApiBaseUrl()}/api/connectors/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ idToken }),
      });
      const data: AuthResponse | null = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || data?.message || `Google sign-in failed (${response.status})`);
      if (!data) throw new Error("The server returned an invalid Google sign-in response.");
      finishSignIn(data);
    } catch (cause) {
      submissionLock.current = false;
      setLoading(false);
      setError(cause instanceof Error ? cause.message : "Google sign-in failed.");
    }
  }

  return (
    <main className="auth-page">
      <Link href="/" className="auth-brand" aria-label="Koombo Connector home"><span className="brand-mark">K</span><div><strong>Koombo</strong><small>CONNECTOR</small></div></Link>
      <section className="auth-card">
        <span className="auth-kicker">WELCOME BACK</span>
        <h1>Sign in to your account</h1>
        <p className="auth-subtitle">Your network is waiting.</p>
        <GoogleButton onCredential={handleGoogleCredential} disabled={loading} onError={setError} />
        <div className="auth-separator"><span>or sign in with email</span></div>
        <form onSubmit={submit}>
          <label>Email address<input name="email" type="email" placeholder="ama@example.com" autoComplete="email" required disabled={loading} /></label>
          <label>Password<div className="password-field"><input name="password" type={show ? "text" : "password"} placeholder="Enter password" autoComplete="current-password" required disabled={loading} /><button type="button" onClick={()=>setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button></div></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="button" className="forgot-link" onClick={()=>alert("Password reset link would be sent to your email.")}>Forgot password?</button>
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Signing in..." : "Sign in"} <span>→</span></button>
        </form>
        <p className="auth-switch">New to Koombo? <Link href="/signup">Create account</Link></p>
      </section>
    </main>
  );
}
