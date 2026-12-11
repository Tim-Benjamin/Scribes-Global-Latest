// POST /media-submit
// Body: { title, description?, media_type('image'|'video'|'audio'|'written'),
//         submitter_name?, submitter_email?, category?,
//         file_path?,                                   ← preferred (see below)
//         file_base64?, file_name?, file_mime?,         ← legacy, small files only
//         website? }
// Ok (201): { ok: true, status: 'pending', message }
//
// `media_content` rows always start 'pending' (media_content_public only
// shows 'approved'). image/video/audio need a file; 'written' pieces can be
// text-only (the piece itself goes in `description`) or attach a PDF.
//
// Files: the browser first calls media-upload-url for a one-time signed
// upload token, uploads straight into the PRIVATE media-submissions bucket,
// then sends the returned `file_path` here. This function checks the object
// really exists under uploads/<uuid>/ and isn't already attached to another
// submission. `file_base64` still works for small files (8 MB) so older
// clients keep working.

import { readJsonBody, isResponse } from "../_shared/request.ts";
import { ok, fail, ApiError } from "../_shared/response.ts";
import { admin, resolveUser } from "../_shared/supabase.ts";
import { checkRateLimit, callerIp } from "../_shared/ratelimit.ts";
import * as v from "../_shared/validate.ts";
import { ALLOWED_MIME, MEDIA_TYPES, SUBMISSIONS_BUCKET, UPLOAD_PATH_RE, safeFileName, type MediaType } from "../_shared/media.ts";

const MAX_BASE64_BYTES = 8 * 1024 * 1024;
const MAX_WRITTEN_CHARS = 20000;
const MAX_DESCRIPTION_CHARS = 5000;

Deno.serve(async (req) => {
  const body = await readJsonBody(req);
  if (isResponse(body)) return body;

  try {
    const db = admin();

    if (v.isHoneypotTripped(body)) {
      return ok(req, { status: "pending", message: "Thank you! Your submission is awaiting review." }, 201);
    }

    const fields: Record<string, string> = {};
    const titleErr = v.stringLength(body.title, 1, 255);
    if (titleErr) fields.title = titleErr;
    const mediaType = body.media_type as string;
    const typeErr = v.oneOf(mediaType, MEDIA_TYPES);
    if (typeErr) fields.media_type = typeErr;
    const isWritten = mediaType === "written";
    const descErr = v.optionalString(body.description, isWritten ? MAX_WRITTEN_CHARS : MAX_DESCRIPTION_CHARS);
    if (descErr) fields.description = descErr;
    const nameErr = v.stringLength(body.submitter_name, 1, 255);
    if (nameErr) fields.submitter_name = "Tell us your name (or the name you create under).";
    const emailErr = v.email(body.submitter_email);
    if (emailErr) fields.submitter_email = emailErr;
    const categoryErr = v.optionalString(body.category, 100);
    if (categoryErr) fields.category = categoryErr;

    const hasPath = typeof body.file_path === "string" && body.file_path.length > 0;
    const hasBase64 = typeof body.file_base64 === "string" && body.file_base64.length > 0;
    const needsFile = typeErr === null && !isWritten;

    if (needsFile && !hasPath && !hasBase64) {
      fields.file = "Please attach a file for this type of work.";
    }
    if (isWritten && !hasPath && !hasBase64) {
      const text = typeof body.description === "string" ? body.description.trim() : "";
      if (text.length < 20) fields.description = "Paste your piece here (at least a few lines), or attach a PDF.";
    }

    // --- pre-uploaded file (preferred) ---
    let filePath: string | null = null;
    if (hasPath) {
      const path = body.file_path as string;
      if (!UPLOAD_PATH_RE.test(path)) {
        fields.file = "Upload not recognised. Please upload the file again.";
      } else {
        const dir = path.slice(0, path.lastIndexOf("/"));
        const name = path.slice(path.lastIndexOf("/") + 1);
        const { data: listed, error: listErr } = await db.storage.from(SUBMISSIONS_BUCKET).list(dir, { limit: 10 });
        if (listErr) throw listErr;
        if (!listed?.some((o) => o.name === name)) {
          fields.file = "We couldn't find your upload. Please upload the file again.";
        } else {
          const { count, error: usedErr } = await db
            .from("media_content")
            .select("id", { count: "exact", head: true })
            .eq("file_path", path);
          if (usedErr) throw usedErr;
          if ((count ?? 0) > 0) fields.file = "This upload was already submitted.";
          else filePath = path;
        }
      }
    }

    // --- legacy base64 (small files) ---
    let fileBytes: Uint8Array | null = null;
    if (!hasPath && hasBase64) {
      try {
        const raw = body.file_base64 as string;
        const base64 = raw.includes(",") ? raw.split(",").pop()! : raw;
        fileBytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      } catch {
        fields.file = "Invalid file data.";
      }
      if (fileBytes && fileBytes.byteLength > MAX_BASE64_BYTES) {
        fields.file = "File is too large for this upload method (8 MB).";
      }
      if (fileBytes && typeErr === null) {
        const allowed = ALLOWED_MIME[mediaType as MediaType];
        if (!body.file_mime || !allowed.includes(body.file_mime as string)) {
          fields.file = `Must be one of: ${allowed.join(", ")}.`;
        }
      }
    }

    if (Object.keys(fields).length > 0) {
      throw new ApiError("validation_failed", "Check the highlighted fields.", fields);
    }

    const user = await resolveUser(req);
    const rateKey = `media-submit:${user?.id ?? callerIp(req)}`;
    if (!(await checkRateLimit(db, rateKey, 5, 3600))) {
      throw new ApiError("rate_limited", "Too many submissions. Try again later.");
    }

    if (fileBytes) {
      filePath = `uploads/${crypto.randomUUID()}/${safeFileName(body.file_name)}`;
      const { error: uploadErr } = await db.storage
        .from(SUBMISSIONS_BUCKET)
        .upload(filePath, fileBytes, {
          contentType: (body.file_mime as string) ?? "application/octet-stream",
          upsert: false,
        });
      if (uploadErr) throw uploadErr;
    }

    const { error: insErr } = await db.from("media_content").insert({
      user_id: user?.id ?? null,
      title: (body.title as string).trim(),
      description: typeof body.description === "string" && body.description.trim() ? body.description.trim() : null,
      media_type: mediaType,
      file_path: filePath,
      submitter_name: (body.submitter_name as string).trim(),
      submitter_email: (body.submitter_email as string).trim().toLowerCase(),
      category: typeof body.category === "string" && body.category.trim() ? body.category.trim() : "general",
    });
    if (insErr) throw insErr;

    return ok(req, { status: "pending", message: "Thank you! Your work is with our team for review." }, 201);
  } catch (err) {
    if (err instanceof ApiError) return fail(req, err.code, err.message, err.fields);
    console.error("media-submit error", err);
    return fail(req, "server_error", "Something went wrong. Please try again.");
  }
});
