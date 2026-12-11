// POST /media-upload-url
// Body: { media_type, file_name, file_mime, file_size, website? }
// Ok (200): { ok: true, path, token }
//
// Step 1 of "Share your creative work" for files. Returns a one-time signed
// upload token for a fresh path in the PRIVATE media-submissions bucket. The
// browser uploads straight to Storage with it (no 8 MB JSON limit), then
// calls media-submit with { file_path: path, ...details } to create the
// pending submission. Nothing is public until an admin approves it.

import { readJsonBody, isResponse } from "../_shared/request.ts";
import { ok, fail, ApiError } from "../_shared/response.ts";
import { admin, resolveUser } from "../_shared/supabase.ts";
import { checkRateLimit, callerIp } from "../_shared/ratelimit.ts";
import * as v from "../_shared/validate.ts";
import { ALLOWED_MIME, MAX_UPLOAD_BYTES, MEDIA_TYPES, SUBMISSIONS_BUCKET, safeFileName, type MediaType } from "../_shared/media.ts";

Deno.serve(async (req) => {
  const body = await readJsonBody(req);
  if (isResponse(body)) return body;

  try {
    const db = admin();

    // Bots filling the hidden field get a token-shaped nothing.
    if (v.isHoneypotTripped(body)) {
      throw new ApiError("bad_request", "Upload could not be started.");
    }

    const fields: Record<string, string> = {};
    const mediaType = body.media_type as string;
    const typeErr = v.oneOf(mediaType, MEDIA_TYPES);
    if (typeErr) fields.media_type = typeErr;

    const size = Number(body.file_size);
    if (!Number.isFinite(size) || size <= 0) {
      fields.file = "Choose a file to upload.";
    } else if (size > MAX_UPLOAD_BYTES) {
      fields.file = `That file is too large. The limit is ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`;
    }

    if (!typeErr) {
      const allowed = ALLOWED_MIME[mediaType as MediaType];
      const mime = typeof body.file_mime === "string" ? body.file_mime : "";
      if (!allowed.includes(mime)) {
        fields.file = `This file type isn't supported for ${mediaType}. Allowed: ${allowed.map((m) => m.split("/")[1]).join(", ")}.`;
      }
    }

    if (Object.keys(fields).length > 0) {
      throw new ApiError("validation_failed", "Check the highlighted fields.", fields);
    }

    const user = await resolveUser(req);
    const rateKey = `media-upload-url:${user?.id ?? callerIp(req)}`;
    if (!(await checkRateLimit(db, rateKey, 10, 3600))) {
      throw new ApiError("rate_limited", "Too many uploads. Try again later.");
    }

    const path = `uploads/${crypto.randomUUID()}/${safeFileName(body.file_name)}`;
    const { data, error } = await db.storage.from(SUBMISSIONS_BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw error ?? new Error("No upload token returned");

    return ok(req, { path: data.path, token: data.token });
  } catch (err) {
    if (err instanceof ApiError) return fail(req, err.code, err.message, err.fields);
    console.error("media-upload-url error", err);
    return fail(req, "server_error", "Couldn't start the upload. Please try again.");
  }
});
