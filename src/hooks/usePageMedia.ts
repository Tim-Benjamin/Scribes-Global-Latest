import { useEffect, useState } from "react";
import { getPageMedia, toBackdrop, type Backdrop } from "../lib/supabase/queries/pageMedia";

/**
 * Loads admin-chosen backgrounds for the given keys. Missing keys (or a
 * database without the page_media table yet) simply resolve to no backdrop,
 * so pages fall back to their default look.
 */
export function usePageMedia(keys: string[]) {
  const signature = keys.join("|");
  const [state, setState] = useState<{ sig: string; map: Record<string, Backdrop> }>({ sig: "", map: {} });

  useEffect(() => {
    let cancelled = false;
    getPageMedia(signature.split("|")).then(({ data }) => {
      if (cancelled) return;
      const map: Record<string, Backdrop> = {};
      (data ?? []).forEach((row) => {
        const b = toBackdrop(row);
        if (b) map[row.key] = b;
      });
      setState({ sig: signature, map });
    });
    return () => {
      cancelled = true;
    };
  }, [signature]);

  return { backdrops: state.map, ready: state.sig === signature };
}
