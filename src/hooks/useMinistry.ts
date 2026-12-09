import { useCallback, useEffect, useState } from "react";
import {
  getActiveMinistries,
  getMinistryBySlug,
  type MinistryRow,
  type MinistryWithMedia,
} from "../lib/supabase/queries/ministries";

type MinistryState = {
  ministry: MinistryWithMedia | null;
  loading: boolean;
  error: string | null;
};

export function useMinistry(slug?: string) {
  const [state, setState] = useState<MinistryState>({ ministry: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    const request = slug
      ? getMinistryBySlug(slug)
      : Promise.resolve({ data: null, error: { message: "No ministry was specified." } });
    void request.then(({ data, error }) => {
      if (!alive) return;
      if (error) {
        console.error("[Ministry] Failed to load ministry:", error);
        setState({ ministry: null, loading: false, error: error.message || "Unable to load this ministry." });
        return;
      }
      setState({ ministry: data, loading: false, error: null });
    });
    return () => {
      alive = false;
    };
  }, [slug, attempt]);

  const refetch = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, refetch };
}

export function useMinistries() {
  const [ministries, setMinistries] = useState<MinistryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    void getActiveMinistries().then(({ data, error }) => {
      if (!alive) return;
      if (error) console.error("[Ministries] Failed to load ministries:", error);
      setMinistries(data ?? []);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  return { ministries, loading };
}
