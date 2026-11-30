import { useState, type FormEvent } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "./lib/useAdminAuth";
import "./admin.css";

export default function AdminLogin() {
  const { status, isStaff, signIn } = useAdminAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "signed-in" && isStaff) {
    const from = (location.state as { from?: string } | null)?.from ?? "/admin";
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const signInError = await signIn(email, password);
    setSubmitting(false);
    if (signInError) {
      setError(
        signInError.message.includes("Invalid login credentials")
          ? "Incorrect email or password."
          : signInError.message,
      );
    }
  }

  return (
    <div className="admin-auth">
      <form className="admin-auth__card" onSubmit={handleSubmit}>
        <h1 className="admin-auth__title">Scribes Global Admin</h1>
        <p className="admin-auth__subtitle">Sign in to manage the site.</p>

        <label className="admin-field">
          <span>Email</span>
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="admin-field">
          <span>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p className="admin-auth__error" role="alert">{error}</p>}

        <button type="submit" className="admin-button admin-button--primary" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
