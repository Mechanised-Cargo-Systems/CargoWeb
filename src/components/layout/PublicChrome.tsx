"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Nav } from "./Nav";
import { Footer } from "./Footer";

/**
 * Wraps the public top-pill nav and newsletter footer so they skip
 * mounting entirely on /portal/* routes. The portal section owns its
 * own chrome (minimal top bar in Chunk 2, bottom-centered pill nav
 * from Chunk 3), and mixing the public marketing shell into the
 * authenticated product area would just confuse the surface.
 *
 * Note: the cookie-consent surface (ConsentMount) is mounted at the ROOT
 * layout, not inside PublicChrome, so the preference center is reachable
 * from inside the portal too (via the UserMenu). The banner itself is
 * still gated to public routes inside ConsentShell via usePathname.
 * See review finding F3.
 *
 * Doing the gate here, in the layout, instead of inside Nav/Footer
 * keeps React's rules of hooks clean — those components can call
 * however many hooks they want, we just don't render them at all
 * when we don't want them.
 */
export function PublicChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const inPortal = pathname?.startsWith("/portal") ?? false;
  return (
    <>
      {!inPortal && <Nav />}
      {children}
      {!inPortal && <Footer />}
    </>
  );
}
