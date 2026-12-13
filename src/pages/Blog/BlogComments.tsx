import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  formatCommentDate,
  getPostComments,
  getSiteModes,
  type BlogComment,
  type FeatureMode,
} from "../../lib/supabase/queries/blog";
import { EdgeFunctionError, invokeFunction } from "../../lib/supabase/mutations/invoke";

const ME_KEY = "sg-commenter";

function rememberedMe(): { name: string; email: string } {
  try {
    const v = JSON.parse(localStorage.getItem(ME_KEY) ?? "{}");
    return { name: typeof v.name === "string" ? v.name : "", email: typeof v.email === "string" ? v.email : "" };
  } catch {
    return { name: "", email: "" };
  }
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "R";
}

type FormProps = {
  postId: number;
  parentId?: number | null;
  replyTo?: string;
  onCancel?: () => void;
  compact?: boolean;
};

function CommentForm({ postId, parentId = null, replyTo, onCancel, compact }: FormProps) {
  const [me] = useState(rememberedMe);
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [content, setContent] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !content.trim()) {
      setError("Add your name, email and a comment.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await invokeFunction<{ message: string }>(
        "add-comment",
        {
          post_id: postId,
          content: content.trim(),
          guest_name: name.trim(),
          guest_email: email.trim(),
          ...(parentId ? { parent_id: parentId } : {}),
          website,
        },
        "Couldn't send your comment. Try again.",
      );
      try {
        localStorage.setItem(ME_KEY, JSON.stringify({ name: name.trim(), email: email.trim() }));
      } catch {
        /* private mode */
      }
      setContent("");
      setDone(res.message || "Thank you! Your comment is awaiting approval.");
    } catch (err) {
      setError(err instanceof EdgeFunctionError ? err.message : "Couldn't send your comment. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="bc-done" role="status">
        <p>{done}</p>
        <button type="button" className="bc-link" onClick={() => (onCancel ? onCancel() : setDone(null))}>
          {onCancel ? "Close" : "Write another"}
        </button>
      </div>
    );
  }

  const id = parentId ? `r${parentId}` : "new";
  return (
    <form className={`bc-form${compact ? " bc-form--reply" : ""}`} onSubmit={submit} noValidate>
      {replyTo ? <p className="bc-replying">Replying to {replyTo}</p> : null}
      <label className="bc-field bc-field--full">
        <span>{parentId ? "Your reply" : "Your comment"}</span>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={2000}
          rows={compact ? 3 : 4}
          required
          placeholder={parentId ? "" : "What stayed with you?"}
        />
      </label>
      <label className="bc-field">
        <span>Name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" required />
      </label>
      <label className="bc-field">
        <span>Email <em>(not shown)</em></span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </label>
      <label className="bc-hp" aria-hidden="true">
        Website
        <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} name={`website-${id}`} />
      </label>
      {error ? <p className="bc-error" role="alert">{error}</p> : null}
      <div className="bc-actions">
        <button type="submit" className="bc-send" disabled={busy}>
          {busy ? "Sending…" : parentId ? "Send reply" : "Post comment"}
        </button>
        {onCancel ? (
          <button type="button" className="bc-link" onClick={onCancel}>Cancel</button>
        ) : null}
        <span className="bc-note">Comments show once approved.</span>
      </div>
    </form>
  );
}

function CommentItem({ c, replies, postId, canWrite }: { c: BlogComment; replies: BlogComment[]; postId: number; canWrite: boolean }) {
  const [replying, setReplying] = useState(false);
  return (
    <li className="bc-item">
      <div className="bc-row">
        <span className="bc-avatar" aria-hidden="true">{initials(c.author_name)}</span>
        <div className="bc-main">
          <p className="bc-who">
            <strong>{c.author_name}</strong>
            <time dateTime={c.created_at}>{formatCommentDate(c.created_at)}</time>
          </p>
          <p className="bc-text">{c.content}</p>
          {canWrite ? (
            <button type="button" className="bc-link" onClick={() => setReplying((v) => !v)} aria-expanded={replying}>
              Reply
            </button>
          ) : null}
        </div>
      </div>
      {replies.length ? (
        <ul className="bc-replies">
          {replies.map((r) => (
            <li key={r.id} className="bc-item">
              <div className="bc-row">
                <span className="bc-avatar bc-avatar--sm" aria-hidden="true">{initials(r.author_name)}</span>
                <div className="bc-main">
                  <p className="bc-who">
                    <strong>{r.author_name}</strong>
                    <time dateTime={r.created_at}>{formatCommentDate(r.created_at)}</time>
                  </p>
                  <p className="bc-text">{r.content}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {replying ? (
        <div className="bc-replies">
          <CommentForm postId={postId} parentId={c.id} replyTo={c.author_name} onCancel={() => setReplying(false)} compact />
        </div>
      ) : null}
    </li>
  );
}

/** Approved comments for a story, with replies, and a form to add one. */
export default function BlogComments({ postId }: { postId: number }) {
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [mode, setMode] = useState<FeatureMode>("anonymous");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getPostComments(postId), getSiteModes()]).then(([res, modes]) => {
      if (!active) return;
      setComments(res.comments);
      setMode(modes.comments_mode);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [postId]);

  const { top, repliesOf } = useMemo(() => {
    const byId = new Map(comments.map((c) => [c.id, c]));
    const top = comments.filter((c) => !c.parent_id || !byId.has(c.parent_id));
    // Replies to replies sit under the top comment of their thread.
    const rootOf = (c: BlogComment) => {
      let cur = c;
      for (let i = 0; i < 20 && cur.parent_id; i++) {
        const parent = byId.get(cur.parent_id);
        if (!parent) break;
        cur = parent;
      }
      return cur.id;
    };
    const repliesOf = new Map<number, BlogComment[]>();
    for (const c of comments) {
      if (c.parent_id && byId.has(c.parent_id)) {
        const root = rootOf(c);
        repliesOf.set(root, [...(repliesOf.get(root) ?? []), c]);
      }
    }
    return { top, repliesOf };
  }, [comments]);

  if (!loaded || mode === "hidden") return null;
  const canWrite = mode === "anonymous";

  return (
    <section className="bc" aria-labelledby="bc-title">
      <h2 id="bc-title" className="bc-title">
        Comments <span className="bc-count nums">{comments.length}</span>
      </h2>

      {canWrite ? (
        <CommentForm postId={postId} />
      ) : (
        <p className="bc-note">Only signed-in members can comment on stories.</p>
      )}

      {top.length ? (
        <ul className="bc-list">
          {top.map((c) => (
            <CommentItem key={c.id} c={c} replies={repliesOf.get(c.id) ?? []} postId={postId} canWrite={canWrite} />
          ))}
        </ul>
      ) : (
        <p className="bc-empty">No comments yet. Be the first to share what this story stirred in you.</p>
      )}
    </section>
  );
}
