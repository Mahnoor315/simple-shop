"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

// SIGN-UP PAGE - creates a new user in Supabase Auth.
// The database trigger (handle_new_user) then creates the profile row.
export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSignup(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim() } },
    });

    setBusy(false);

    if (error) {
      setError(error.message);
    } else if (data.session) {
      // Email confirmation is OFF: the user is logged in immediately.
      router.push("/");
    } else {
      // Email confirmation is ON: the user must click the link in their email.
      setInfo("Account created! Please check your email and click the confirmation link, then log in.");
    }
  }

  return (
    <div className="form-box">
      <h1>Create account</h1>
      <form onSubmit={handleSignup}>
        <label htmlFor="name">Full name</label>
        <input
          id="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="password">Password (at least 6 characters)</label>
        <input
          id="password"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <div className="msg err">{error}</div>}
        {info && <div className="msg ok">{info}</div>}

        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Creating account..." : "Sign up"}
        </button>
      </form>
      <p className="muted">
        Already have an account? <Link href="/login"><b>Log in</b></Link>
      </p>
    </div>
  );
}
