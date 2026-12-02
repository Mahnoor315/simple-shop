"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

// LOGIN PAGE - Supabase Auth checks the email and password for us.
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleLogin(e) {
    e.preventDefault(); // stop the browser from reloading the page
    setBusy(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    setBusy(false);
    if (error) setError(error.message);
    else router.push("/");
  }

  return (
    <div className="form-box">
      <h1>Log in</h1>
      <form onSubmit={handleLogin}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <div className="msg err">{error}</div>}

        <button className="btn" type="submit" disabled={busy}>
          {busy ? "Logging in..." : "Log in"}
        </button>
      </form>
      <p className="muted">
        No account yet? <Link href="/signup"><b>Sign up</b></Link>
      </p>
    </div>
  );
}
