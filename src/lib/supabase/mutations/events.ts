import { invokeFunction, toId } from "./invoke";

/* =========================================================
   REGISTRATION  →  supabase/functions/event-register
========================================================= */

export type RegisterEventPayload = {
  event_id: number | string;
  name: string;
  email: string;
  phone?: string;
  chapter?: string;
  dietary_needs?: string;
  additional_info?: string;
  website?: string;
};

export type RegisterEventResult = {
  status?: string;
  registration_count?: number;
  message?: string;
};

export async function registerEvent(payload: RegisterEventPayload) {
  return invokeFunction<RegisterEventResult>(
    "event-register",
    {
      event_id: toId(payload.event_id),
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone?.trim() || null,
      chapter: payload.chapter?.trim() || null,
      dietary_needs: payload.dietary_needs?.trim() || null,
      additional_info: payload.additional_info?.trim() || null,
      website: payload.website ?? "",
    },
    "Unable to register for this event.",
  );
}

/* =========================================================
   RSVP  →  supabase/functions/event-rsvp
========================================================= */

export type EventRsvpResponse = "yes" | "no" | "maybe";

export type RsvpEventPayload = {
  event_id: number | string;
  name: string;
  email: string;
  phone?: string;
  response: EventRsvpResponse;
  guests_count: number;
  message?: string;
  website?: string;
};

export type RsvpEventResult = {
  status?: string;
  message?: string;
};

export async function rsvpEvent(payload: RsvpEventPayload) {
  return invokeFunction<RsvpEventResult>(
    "event-rsvp",
    {
      event_id: toId(payload.event_id),
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone?.trim() || null,
      response: payload.response,
      guests_count: Math.max(1, Math.floor(payload.guests_count) || 1),
      message: payload.message?.trim() || null,
      website: payload.website ?? "",
    },
    "Unable to submit your RSVP.",
  );
}
