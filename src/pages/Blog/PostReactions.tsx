import { formatCount } from "../../lib/supabase/queries/blog";
import type { PostCountsApi } from "./usePostCounts";

function Eye() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function Heart({ filled }: { filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.6 4.5 7.1 4.5c2 0 3.6 1.1 4.9 2.9 1.3-1.8 2.9-2.9 4.9-2.9 3.5 0 5.7 3.5 4.4 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type Api = PostCountsApi;

/** Small counts for the story's header. */
export function PostStats({ api }: { api: Api }) {
  return (
    <span className="bp-stats">
      <span className="bp-stat" title="Views">
        <Eye />
        <span className="nums">{formatCount(api.views)}</span>
        <span className="sr-only">{api.views === 1 ? "view" : "views"}</span>
      </span>
      {api.mode !== "hidden" ? (
        <span className="bp-stat" title="Likes">
          <Heart filled={api.liked} />
          <span className="nums">{formatCount(api.likes)}</span>
          <span className="sr-only">{api.likes === 1 ? "like" : "likes"}</span>
        </span>
      ) : null}
    </span>
  );
}

/** The big like button at the end of a story. */
export function LikeButton({ api }: { api: Api }) {
  if (api.mode === "hidden") return null;
  return (
    <div className="bp-like">
      <button
        type="button"
        className={`bp-like-btn${api.liked ? " is-liked" : ""}`}
        onClick={api.toggle}
        aria-pressed={api.liked}
        disabled={api.busy}
      >
        <span className="bp-like-heart" key={api.pop}>
          <Heart filled={api.liked} />
          {api.pop > 0 && api.liked ? (
            <span className="bp-like-burst" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => <i key={i} style={{ ["--a" as string]: `${i * 45}deg` }} />)}
            </span>
          ) : null}
        </span>
        <span>{api.liked ? "You liked this" : "Like this story"}</span>
        <span className="bp-like-count nums">{formatCount(api.likes)}</span>
      </button>
      {api.message ? <p className="bp-like-msg" role="status">{api.message}</p> : null}
    </div>
  );
}
