"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const LOGIN_URL = "http://localhost:4000/login";
const TOKEN_KEY = "token";

// Never log the email, password or token anywhere in this file.
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A ref updates at once, so it blocks a second submit fired before the
  // re-render that disables the button.
  const inFlight = useRef(false);
  const id = useId();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return;

    inFlight.current = true;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(LOGIN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (res.status === 200) {
        const data: unknown = await res.json().catch(() => null);
        const token =
          data && typeof data === "object" && "token" in data ? data.token : null;
        if (typeof token !== "string" || token === "") {
          setError("Something went wrong. Please try again.");
          inFlight.current = false;
          setSubmitting(false);
          return;
        }
        localStorage.setItem(TOKEN_KEY, token);
        // Replace, so the Back button doesn't return to the login form.
        // inFlight stays true so the form can't resubmit while leaving.
        router.replace("/tasks");
        return;
      }

      if (res.status === 401) {
        // Keep the typed email so the user only has to fix what's wrong.
        setError("Invalid email or password");
      } else if (res.status === 429) {
        setError("Too many attempts. Please wait a minute and try again.");
      } else {
        setError(`Something went wrong (status ${res.status}). Please try again.`);
      }
    } catch {
      // Server unreachable, CORS block, or localStorage unavailable.
      setError("Could not sign in. Please try again.");
    }

    inFlight.current = false;
    setSubmitting(false);
  }

  return (
    <main>
      <div className="container">
        <h1 className="page-title">Log in</h1>
        <form className="add-lead-form" onSubmit={handleSubmit} aria-label="Log in">
          <div className="form-field">
            <label htmlFor={`${id}-email`}>Email</label>
            <input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${id}-password`}>Password</label>
            <input
              id={`${id}-password`}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="add-lead-btn" disabled={submitting}>
            {submitting ? "Logging in..." : "Log in"}
          </button>
          {error && (
            <p className="leads-error" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>
    </main>
  );
}
