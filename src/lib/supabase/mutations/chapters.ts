import { invokeFunction, toId } from "./invoke";

export type JoinChapterPayload = {
  chapter_id: number | string;
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  message?: string;
  website?: string;
};

export type JoinChapterResult = {
  status?: string;
  message?: string;
};

/* =========================================================
   JOIN CHAPTER  →  supabase/functions/chapter-join-request
========================================================= */

export async function joinChapter(payload: JoinChapterPayload) {
  return invokeFunction<JoinChapterResult>(
    "chapter-join-request",
    {
      chapter_id: toId(payload.chapter_id),
      first_name: payload.first_name.trim(),
      last_name: payload.last_name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone?.trim() || null,
      message: payload.message?.trim() || null,
      website: payload.website ?? "",
    },
    "Unable to submit your request.",
  );
}
