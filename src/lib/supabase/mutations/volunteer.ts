import { invokeFunction, toId } from "./invoke";

/* =========================================================
   TYPES
========================================================= */

export type VolunteerApplicationPayload = {
  opportunity_id?: number | string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  availability: string;
  skills: string;
  motivation: string;
  chapter?: string;
  website?: string;
};

export type VolunteerApplicationResult = {
  status?: string;
  message?: string;
};

/* =========================================================
   APPLY  →  supabase/functions/volunteer-apply
========================================================= */

export async function applyVolunteer(payload: VolunteerApplicationPayload) {
  const opportunityId =
    payload.opportunity_id === undefined || payload.opportunity_id === null || payload.opportunity_id === ""
      ? null
      : toId(payload.opportunity_id);

  return invokeFunction<VolunteerApplicationResult>(
    "volunteer-apply",
    {
      opportunity_id: opportunityId,
      first_name: payload.first_name.trim(),
      last_name: payload.last_name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: payload.phone.trim(),
      availability: payload.availability.trim(),
      skills: payload.skills.trim(),
      motivation: payload.motivation.trim(),
      chapter: payload.chapter?.trim() || null,
      website: payload.website ?? "",
    },
    "Unable to submit volunteer application.",
  );
}
