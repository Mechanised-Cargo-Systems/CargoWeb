"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Catches Supabase auth errors delivered in the URL fragment (hash).
 *
 * Supabase posts failures like
 *   #error=access_denied&error_code=otp_expired&error_description=…
 * which the server can't read — only client JS can parse `window.location.hash`.
 * This mounts on every page we care about (currently root + /portal) and:
 *
 *   1. Parses the hash for `error_code` or `error`.
 *   2. Rewrites to `/portal?error=<code>` using router.replace() so the
 *      MagicLinkForm's existing ERROR_MESSAGES map can show friendly copy.
 *   3. Strips the hash either way, so a reload doesn't re-trigger the catch.
 *
 * Deliberately a no-op on server render — there's no hash on the server.
 */
export function AuthErrorCatcher() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Supabase posts the error in the fragment (standard OAuth-style
    // response) AND repeats it in the query string, so we read both.
    const hashParams = window.location.hash
      ? new URLSearchParams(window.location.hash.slice(1))
      : null;
    const queryParams = new URLSearchParams(window.location.search);

    const pickError = (p: URLSearchParams | null) =>
      p ? p.get("error_code") ?? p.get("error") : null;

    const errorCode = pickError(hashParams) ?? pickError(queryParams);
    if (!errorCode) return;

    // Already on the portal landing? Just strip the hash so a reload doesn't
    // re-fire. The server-rendered form has already read the query param.
    const onPortalLanding = window.location.pathname === "/portal";
    if (onPortalLanding) {
      if (window.location.hash) {
        const cleanUrl = window.location.pathname + window.location.search;
        window.history.replaceState(null, "", cleanUrl);
      }
      return;
    }

    // Anywhere else (home, random route from a misconfigured Site URL):
    // bounce to the portal landing with the code so MagicLinkForm can
    // translate it into friendly copy.
    router.replace(`/portal?error=${encodeURIComponent(errorCode)}`);
  }, [router]);

  return null;
}
