import { isRouteErrorResponse, useRouteError } from "react-router-dom";

/**
 * Shown by React Router when a page throws while rendering or loading.
 * Without it, a single bug shows visitors React Router's developer screen
 * ("Unexpected Application Error!").
 *
 * Deliberately has no dependencies on the motion kit, layout or Supabase,
 * so it still renders if one of those is what crashed.
 */
export default function RouteError() {
  const error = useRouteError();

  const isNotFound = isRouteErrorResponse(error) && error.status === 404;
  const title = isNotFound ? "This page doesn't exist." : "Something went wrong.";
  const detail = isNotFound
    ? "The link may be broken or the page may have moved."
    : "Sorry — this page hit an unexpected error. Reloading usually fixes it.";

  if (import.meta.env.DEV) {
    console.error("[RouteError]", error);
  }

  return (
    <main
      role="alert"
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        padding: "2rem",
        background: "#F6F6F6",
        color: "#1a1a1a",
        fontFamily: "'Raleway Variable', Raleway, system-ui, sans-serif",
        textAlign: "center",
      }}
    >
      <div style={{ maxWidth: "32rem" }}>
        <p style={{ margin: 0, fontSize: "0.85rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "#4E0D85" }}>
          Scribes Global
        </p>
        <h1 style={{ margin: "0.75rem 0 1rem", fontSize: "clamp(2rem, 6vw, 3rem)", lineHeight: 1.1 }}>{title}</h1>
        <p style={{ margin: "0 0 2rem", lineHeight: 1.6 }}>{detail}</p>
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
          {!isNotFound && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: "0.8rem 1.6rem",
                borderRadius: "999px",
                border: "none",
                background: "#4E0D85",
                color: "#fff",
                font: "inherit",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload page
            </button>
          )}
          {/* Plain <a>, not <Link>: a full navigation resets whatever state broke. */}
          <a
            href="/"
            style={{
              padding: "0.8rem 1.6rem",
              borderRadius: "999px",
              border: "2px solid #4E0D85",
              color: "#4E0D85",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Go to homepage
          </a>
        </div>
      </div>
    </main>
  );
}
