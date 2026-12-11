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

export default function SignUpPage() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submissionLock = useRef(false);

  function finishSignIn(data: AuthResponse) {
    const profile = data.user || data.profile || data.connector;
    const connectorId = data.connector?._id || profile?.id || profile?._id || data.id;
    if (!data.token || !connectorId) throw new Error("Account created, but the server did not return a connector session.");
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
    const name = String(form.get("name") || "").trim();
    const email = String(form.get("email") || "").trim().toLowerCase();
    const password = String(form.get("password") || "");
    const terms = form.get("terms");
    if (!name || !email || password.length < 8) {
      submissionLock.current = false;
      setLoading(false);
      setError("Complete all fields and use at least 8 password characters.");
      return;
    }
    if (!terms) {
      submissionLock.current = false;
      setLoading(false);
      setError("Please accept the terms to continue.");
      return;
    }

    try {
      const response = await fetch(`${getApiBaseUrl()}/api/connectors/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ fullName: name, email, password }),
      });
      const data: AuthResponse | null = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || data?.message || `Account creation failed (${response.status})`);
      if (!data) throw new Error("The server returned an invalid sign-up response.");
      finishSignIn(data);
    } catch (cause) {
      submissionLock.current = false;
      setLoading(false);
      setError(cause instanceof Error ? cause.message : "Unable to create your connector account.");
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
      if (!response.ok) throw new Error(data?.error || data?.message || `Google sign-up failed (${response.status})`);
      if (!data) throw new Error("The server returned an invalid Google sign-up response.");
      finishSignIn(data);
    } catch (cause) {
      submissionLock.current = false;
      setLoading(false);
      setError(cause instanceof Error ? cause.message : "Google sign-up failed.");
    }
  }

  return (
    <main className="auth-page signup-page">
      <Link href="/" className="auth-brand" aria-label="Koombo Connector home"><span className="brand-mark">K</span><div><strong>Koombo</strong><small>CONNECTOR</small></div></Link>
      <section className="auth-card">
        <span className="auth-kicker">JOIN THE NETWORK</span>
        <h1>Create your account</h1>
        <p className="auth-subtitle">Start earning through every connection.</p>
        <GoogleButton onCredential={handleGoogleCredential} text="signup_with" disabled={loading} onError={setError} />
        <div className="auth-separator"><span>or sign up with email</span></div>
        <form onSubmit={submit}>
          <label>Full name<input name="name" type="text" placeholder="Ama Mensah" autoComplete="name" required disabled={loading} /></label>
          <label>Email address<input name="email" type="email" placeholder="ama@example.com" autoComplete="email" required disabled={loading} /></label>
          <label>Password<div className="password-field"><input name="password" type={show ? "text" : "password"} placeholder="At least 8 characters" autoComplete="new-password" required disabled={loading} /><button type="button" onClick={()=>setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button></div></label>
          <label className="terms"><input name="terms" type="checkbox" disabled={loading} /><span>I agree to the <b>Terms</b> and <b>Privacy Policy</b></span></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="auth-submit" type="submit" disabled={loading}>{loading ? "Creating account..." : "Create account"} <span>→</span></button>
        </form>
        <p className="auth-switch">Already have an account? <Link href="/signin">Sign in</Link></p>
      </section>
    </main>
  );
}
