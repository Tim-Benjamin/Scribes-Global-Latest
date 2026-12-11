import { useState, type FormEvent } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "./lib/useAdminAuth";
import "./admin.css";

export default function AdminLogin() {
  const { status, isStaff, signIn, signOut } = useAdminAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "signed-in" && isStaff) {
    const from = (location.state as { from?: string } | null)?.from ?? "/admin";
    return <Navigate to={from} replace />;
  }

  // Signed in, but the account isn't staff (or is suspended).
  const noAccess = (status === "signed-in" && !isStaff) || status === "inactive";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const signInError = await signIn(email.trim(), password);
    setSubmitting(false);
    if (signInError) {
      setError(
        signInError.message.includes("Invalid login credentials")
          ? "That email and password don't match. Check them and try again."
          : signInError.message,
      );
    }
  }

  return (
    <div className="admin-auth">
      <div className="admin-stage" aria-hidden="true">
        <span className="admin-stage__orb admin-stage__orb--a" />
        <span className="admin-stage__orb admin-stage__orb--b" />
        <span className="admin-stage__orb admin-stage__orb--c" />
      </div>

      <div className="admin-auth__layout">
        <div className="admin-auth__intro">
          <span className="admin-brand">
            <span className="admin-brand__mark" aria-hidden="true" />
            <span className="admin-brand__name">Scribes <b>Admin</b></span>
          </span>
          <p className="admin-auth__verse">
            Write the vision, and make it plain upon tables, that he may run that readeth it.
            <cite>Habakkuk 2:2</cite>
          </p>
        </div>

        <form className="admin-auth__card" onSubmit={handleSubmit} noValidate>
          <h1 className="admin-auth__title">Welcome back.</h1>
          <p className="admin-auth__subtitle">Sign in to manage events, chapters, ministries and everything the community sends in.</p>

          {noAccess ? (
            <div className="admin-auth__error" role="alert">
              This account doesn't have admin access.{" "}
              <button type="button" className="admin-auth__link" onClick={signOut}>Use a different account</button>
            </div>
          ) : null}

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
            <span className="admin-field__password">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="admin-field__reveal"
                onClick={() => setShowPassword((s) => !s)}
                aria-pressed={showPassword}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </span>
          </label>

          {error && <p className="admin-auth__error" role="alert">{error}</p>}

          <button type="submit" className="admin-button admin-button--primary admin-auth__submit" disabled={submitting || !email || !password}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
