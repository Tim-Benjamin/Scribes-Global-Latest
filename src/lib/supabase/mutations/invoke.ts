import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "../client";

/**
 * Names of the Edge Functions in supabase/functions/. Keeping them in one
 * typed list means a typo (e.g. "join-chapter" instead of
 * "chapter-join-request") is a compile error instead of a silent 404.
 */
export type EdgeFunctionName =
  | "chapter-join-request"
  | "volunteer-apply"
  | "event-register"
  | "event-rsvp"
  | "submit-invitation"
  | "newsletter-subscribe"
  | "newsletter-unsubscribe"
  | "confirm-subscription"
  | "media-submit"
  | "media-upload-url"
  | "media-upload-notify"
  | "like-post"
  | "add-comment"
  | "pray-for-request"
  | "submit-prayer-request";

/** Error shape every Edge Function returns (see DATA_CONTRACT_INTERACTIONS.md). */
type ApiErrorBody = {
  ok: false;
  error?: { code?: string; message?: string; fields?: Record<string, string> };
};

export type ApiSuccess<T> = { ok: true } & T;

/**
 * Thrown for any failed call. `message` is always safe to show a visitor;
 * `fields` carries per-input messages for validation_failed (HTTP 422).
 */
export class EdgeFunctionError extends Error {
  code: string;
  fields?: Record<string, string>;

  constructor(message: string, code = "server_error", fields?: Record<string, string>) {
    super(message);
    this.name = "EdgeFunctionError";
    this.code = code;
    this.fields = fields;
  }
}

function toError(body: ApiErrorBody | null | undefined, fallback: string): EdgeFunctionError {
  const err = body?.error;
  const fields = err?.fields && Object.keys(err.fields).length > 0 ? err.fields : undefined;

  let message = err?.message || fallback;
  // The forms only render err.message, so fold field errors into it rather
  // than showing a bare "Check the highlighted fields."
  if (fields) {
    const details = Object.entries(fields)
      .map(([field, msg]) => `${field.replace(/_/g, " ")}: ${msg}`)
      .join(" ");
    message = `${message} ${details}`.trim();
  }
  return new EdgeFunctionError(message, err?.code ?? "server_error", fields);
}

/**
 * Calls an Edge Function and returns its success body, or throws an
 * EdgeFunctionError with the server's own friendly message.
 *
 * supabase.functions.invoke reports any non-2xx status as a
 * FunctionsHttpError whose .message is the generic "Edge Function returned a
 * non-2xx status code"; the useful message is in the response body, so read
 * it from error.context.
 */
export async function invokeFunction<T extends Record<string, unknown>>(
  name: EdgeFunctionName,
  body: Record<string, unknown>,
  fallbackMessage: string,
): Promise<ApiSuccess<T>> {
  const { data, error } = await supabase.functions.invoke<ApiSuccess<T> | ApiErrorBody>(name, { body });

  if (error) {
    if (error instanceof FunctionsHttpError) {
      const parsed = (await (error.context as Response).json().catch(() => null)) as ApiErrorBody | null;
      throw toError(parsed, fallbackMessage);
    }
    // Network failure / function unreachable.
    throw new EdgeFunctionError(fallbackMessage, "network_error");
  }

  if (!data || data.ok !== true) {
    throw toError(data as ApiErrorBody | null, fallbackMessage);
  }

  return data;
}

/** Converts an id that may arrive as a string (e.g. from a URL) to the number the API expects. */
export function toId(id: number | string): number {
  return typeof id === "number" ? id : Number.parseInt(id, 10);
}
