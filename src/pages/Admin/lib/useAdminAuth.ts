import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../../../lib/supabase/client";

export type AdminProfile = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: "super_admin" | "administrator" | "editor" | "ministry_leader" | "member";
  status: "active" | "suspended" | "banned";
};

// Mirrors public.is_admin() / public.is_staff() from migration 001 — kept in
// sync with those SQL definitions deliberately. This is a UI convenience
// (show/hide nav, early "you can't do that" messaging); RLS on the actual
// tables is what really enforces it, so this never needs to be airtight.
const ADMIN_ROLES = new Set(["super_admin", "administrator"]);
const STAFF_ROLES = new Set(["super_admin", "administrator", "editor"]);

type Status = "loading" | "signed-out" | "signed-in" | "inactive";

export function useAdminAuth() {
  const [status, setStatus] = useState<Status>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<AdminProfile | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from("users")
      .select("id, email, first_name, last_name, role, status")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) {
      setProfile(null);
      setStatus("signed-out");
      return;
    }
    setProfile(data as AdminProfile);
    setStatus(data.status === "active" ? "signed-in" : "inactive");
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session) {
        loadProfile(data.session.user.id);
      } else {
        setStatus("signed-out");
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
        setStatus("signed-out");
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error;
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const isStaff = Boolean(profile && STAFF_ROLES.has(profile.role) && profile.status === "active");
  const isAdmin = Boolean(profile && ADMIN_ROLES.has(profile.role) && profile.status === "active");

  return { status, session, profile, isStaff, isAdmin, signIn, signOut };
}
