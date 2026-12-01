import sanitizeHtml from "sanitize-html";

/**
 * Server-side HTML sanitization for rich-text (TipTap output) before it is
 * stored and later rendered with dangerouslySetInnerHTML. This module is the
 * single trust boundary for stored HTML.
 *
 * Uses sanitize-html (pure JS, htmlparser2) rather than DOMPurify + jsdom.
 * isomorphic-dompurify pulled in jsdom, whose transitive dependency chain
 * (html-encoding-sniffer -> @exodus/bytes, an ESM-only file) fails to load
 * under Turbopack on Vercel with ERR_REQUIRE_ESM. That crashed module
 * evaluation of every server-action/render graph importing it — the actual
 * cause of the production "An error occurred in the Server Components render"
 * (React #441) 500s on /portal/requests/[id] (document upload + admin
 * status-change both re-render that route and so hit the poisoned module).
 */

const LINK_ATTRS = ["href", "target", "rel"];
const ALLOWED_SCHEMES = ["http", "https", "mailto"];

/** Message composer allowlist — inline formatting, lists, links, quotes. */
export function sanitizeMessageHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags: ["p", "br", "strong", "em", "u", "ul", "ol", "li", "a", "code", "blockquote"],
    allowedAttributes: { a: LINK_ATTRS },
    allowedSchemes: ALLOWED_SCHEMES,
    disallowedTagsMode: "discard",
  });
}

/** Advisory editor allowlist — adds headings, pre and hr on top of the message set. */
export function sanitizeAdvisoryHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags: [
      "p", "br", "strong", "em", "u", "ul", "ol", "li",
      "a", "code", "pre", "blockquote",
      "h1", "h2", "h3", "h4", "hr",
    ],
    allowedAttributes: { a: LINK_ATTRS },
    allowedSchemes: ALLOWED_SCHEMES,
    disallowedTagsMode: "discard",
  });
}
