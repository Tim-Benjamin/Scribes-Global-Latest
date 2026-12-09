import { invokeFunction } from "./invoke";

export type NewsletterSubscribePayload = {
  email: string;
  name?: string;
  website?: string; // honeypot — always sent empty by real visitors
};

type NewsletterSubscribeResult = {
  status?: "pending" | "active";
  message?: string;
};

/* =========================================================
   SUBSCRIBE  →  supabase/functions/newsletter-subscribe
========================================================= */

export async function subscribeToNewsletter(payload: NewsletterSubscribePayload) {
  const data = await invokeFunction<NewsletterSubscribeResult>(
    "newsletter-subscribe",
    {
      email: payload.email.trim().toLowerCase(),
      name: payload.name?.trim() || undefined,
      website: payload.website ?? "",
    },
    "Unable to subscribe right now. Please try again.",
  );

  return { status: data.status ?? "active", message: data.message ?? "Thanks for subscribing!" };
}
