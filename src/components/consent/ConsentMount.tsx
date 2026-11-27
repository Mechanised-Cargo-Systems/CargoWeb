import { defaultChoices } from "@/lib/consent";
import { serverReadConsent } from "@/lib/consent-server";
import { ConsentShell } from "./ConsentShell";

/**
 * Server Component mounted inside PublicChrome (never inside /portal).
 *
 * Why RSC and not a client component:
 *   - Reading the cookie on the server decides the banner's initial visibility
 *     before the page hydrates. A client-only check would flash the banner for
 *     a frame on every repeat visit — a CLS regression we fixed by deciding
 *     upstream.
 *   - The decision is static for this response. All interactive state lives
 *     downstream in ConsentShell.
 */
export async function ConsentMount() {
  const { hasValidChoice, record } = await serverReadConsent();
  const initialChoices = record?.choices ?? defaultChoices();
  return (
    <ConsentShell
      showBannerInitial={!hasValidChoice}
      initialChoices={initialChoices}
    />
  );
}
