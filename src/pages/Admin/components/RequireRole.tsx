import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "../lib/useAdminAuth";

export default function RequireRole({
  role,
  children,
}: {
  role: "staff" | "admin";
  children: ReactNode;
}) {
  const { status, isStaff, isAdmin } = useAdminAuth();
  const location = useLocation();

  if (status === "loading") {
    return <div className="admin-loading">Loading…</div>;
  }

  if (status !== "signed-in") {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  const allowed = role === "admin" ? isAdmin : isStaff;
  if (!allowed) {
    return (
      <div className="admin-restricted">
        <h2>You don't have access to this page</h2>
        <p>
          {role === "admin"
            ? "This section is restricted to administrators."
            : "This section is restricted to staff accounts."}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
