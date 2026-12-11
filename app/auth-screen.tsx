"use client";

import { FormEvent, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

type AuthScreenProps = {
  client: SupabaseClient | null;
  initialError?: string;
};

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function AuthScreen({ client, initialError = "" }: AuthScreenProps) {
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;

    setBusy(true);
    setMessage("");
    setError("");

    try {
      if (mode === "signUp") {
        const { data, error: signUpError } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setMessage("Check your email to confirm your account, then sign in.");
        }
      } else {
        const { error: signInError } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
      }
    } catch (authError) {
      setError(errorText(authError));
    } finally {
      setBusy(false);
    }
  }

  if (!client) {
    return (
      <main className="auth-shell">
        <section className="auth-card" aria-labelledby="auth-title">
          <div className="brand"><div className="brand-mark">F</div><span>Focus</span></div>
          <h1 id="auth-title">Supabase configuration needed</h1>
          <p>
            Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>frontend/.env.local</code>,
            then restart the development server.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="brand"><div className="brand-mark">F</div><span>Focus</span></div>
        <h1 id="auth-title">{mode === "signIn" ? "Welcome back" : "Create your account"}</h1>
        <p>Your private focus board, synced securely to your account.</p>
        <form className="auth-form" onSubmit={submit}>
          <label>
            Email
            <input
              aria-label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              aria-label="Password"
              type="password"
              autoComplete={mode === "signIn" ? "current-password" : "new-password"}
              minLength={6}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {(error || initialError) && <p className="auth-error" role="alert">{error || initialError}</p>}
          {message && <p className="auth-message" role="status">{message}</p>}
          <button type="submit" className="add-primary auth-submit" disabled={busy}>
            {busy ? "Please wait..." : mode === "signIn" ? "Sign in" : "Create account"}
          </button>
        </form>
        <button
          type="button"
          className="auth-switch"
          onClick={() => {
            setMode((current) => current === "signIn" ? "signUp" : "signIn");
            setMessage("");
            setError("");
          }}
        >
          {mode === "signIn" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </section>
    </main>
  );
}
