import { supabase } from "../client";
import { EdgeFunctionError, invokeFunction } from "./invoke";
import { fileMime, type SubmissionType } from "../../media/submission";

export type CreativeWorkPayload = {
  media_type: SubmissionType;
  title: string;
  description?: string;
  submitter_name: string;
  submitter_email: string;
  file?: File | null;
  website?: string;
};

export type SubmitStage = "uploading" | "submitting";

/**
 * "Share your creative work". Files go straight to the private
 * media-submissions bucket with a one-time signed upload token (step 1),
 * then the submission is recorded as pending review (step 2).
 */
export async function submitCreativeWork(payload: CreativeWorkPayload, onStage?: (stage: SubmitStage) => void) {
  let filePath: string | undefined;

  if (payload.file) {
    onStage?.("uploading");
    const mime = fileMime(payload.file);
    const ticket = await invokeFunction<{ path: string; token: string }>(
      "media-upload-url",
      {
        media_type: payload.media_type,
        file_name: payload.file.name,
        file_mime: mime,
        file_size: payload.file.size,
        website: payload.website ?? "",
      },
      "Couldn't start the upload. Please try again.",
    );

    const { error } = await supabase.storage
      .from("media-submissions")
      .uploadToSignedUrl(ticket.path, ticket.token, payload.file, { contentType: mime });
    if (error) {
      throw new EdgeFunctionError(
        /exceeded|too large|maximum/i.test(error.message)
          ? "That file is too large to upload."
          : "The upload didn't finish. Check your connection and try again.",
        "upload_failed",
      );
    }
    filePath = ticket.path;
  }

  onStage?.("submitting");
  return invokeFunction<{ status?: string; message?: string }>(
    "media-submit",
    {
      media_type: payload.media_type,
      title: payload.title.trim(),
      description: payload.description?.trim() || null,
      submitter_name: payload.submitter_name.trim(),
      submitter_email: payload.submitter_email.trim().toLowerCase(),
      file_path: filePath,
      website: payload.website ?? "",
    },
    "Couldn't send your work. Please try again.",
  );
}
