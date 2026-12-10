"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const SIGNUP_URL = "http://localhost:4000/signup";
const TOKEN_KEY = "token";
const MIN_PASSWORD_LENGTH = 8;
// Something@something.something, with no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Field = "name" | "email" | "password";

// Mirrors the server's rules so most mistakes are caught before a request.
// Returns the first problem found, or null if everything is valid.
function validate(
  name: string,
  email: string,
  password: string,
): { field: Field; message: string } | null {
  if (name.trim() === "") {
    return { field: "name", message: "Please enter your name." };
  }
  if (!EMAIL_PATTERN.test(email.trim())) {
    return { field: "email", message: "Please enter a valid email address." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      field: "password",
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
  }
  return null;
}

// Never log the password or token anywhere in this file.
export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<Field | null>(null);
  // A ref updates at once, so it blocks a second submit fired before the
  // re-render that disables the button.
  const inFlight = useRef(false);
  const id = useId();

  function fail(message: string, field: Field | null = null) {
    setError(message);
    setInvalidField(field);
    inFlight.current = false;
    setSubmitting(false);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return;

    const problem = validate(name, email, password);
    if (problem) {
      setError(problem.message);
      setInvalidField(problem.field);
      document.getElementById(`${id}-${problem.field}`)?.focus();
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    setError(null);
    setInvalidField(null);

    try {
      const res = await fetch(SIGNUP_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      });

      if (res.status === 201) {
        // The body may be empty or have no token; both mean "go log in".
        const data: unknown = await res.json().catch(() => null);
        const token =
          data && typeof data === "object" && "token" in data ? data.token : null;
        if (typeof token === "string" && token !== "") {
          localStorage.setItem(TOKEN_KEY, token);
          router.replace("/tasks");
        } else {
          router.replace("/login");
        }
        // inFlight stays true so the form can't resubmit while leaving.
        return;
      }

      if (res.status === 409) {
        fail("An account with that email already exists.", "email");
      } else if (res.status === 429) {
        fail("Too many attempts. Please wait a minute and try again.");
      } else if (res.status === 400 || res.status === 422) {
        // The server rejected a field. Show its message if it sent one.
        const data: unknown = await res.json().catch(() => null);
        const message =
          data && typeof data === "object" && "error" in data && typeof data.error === "string"
            ? data.error
            : "Please check your details and try again.";
        fail(message);
      } else {
        fail(`Something went wrong (status ${res.status}). Please try again.`);
      }
    } catch {
      // Server unreachable, CORS block, or localStorage unavailable.
      fail("Could not sign up. Please try again.");
    }
  }

  return (
    <main>
      <div className="container">
        <h1 className="page-title">Sign up</h1>
        {/* noValidate: our own checks show one consistent message instead of
            the browser's popups. The attributes still help autofill and
            password managers. */}
        <form className="add-lead-form" onSubmit={handleSubmit} aria-label="Sign up" noValidate>
          <div className="form-field">
            <label htmlFor={`${id}-name`}>Name</label>
            <input
              id={`${id}-name`}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={invalidField === "name"}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${id}-email`}>Email</label>
            <input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={invalidField === "email"}
              required
            />
          </div>
          <div className="form-field">
            <label htmlFor={`${id}-password`}>Password</label>
            <input
              id={`${id}-password`}
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={invalidField === "password"}
              required
            />
          </div>
          <button type="submit" className="add-lead-btn" disabled={submitting}>
            {submitting ? "Signing up..." : "Sign up"}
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
