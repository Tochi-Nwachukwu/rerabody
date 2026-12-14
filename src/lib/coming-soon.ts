/**
 * Coming soon mode: which paths stay open while the store is closed to visitors.
 * Everything else is rewritten to /coming-soon by src/proxy.ts (staff still see the store).
 */

export const COMING_SOON_PATH = "/coming-soon";

const OPEN_PREFIXES = [
  "/admin",
  "/api",
  "/_next",
  "/_vercel",
  COMING_SOON_PATH,
  "/unsubscribe",
  // Links in emails (staff password reset, email verification) must keep working.
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

// Policy pages are linked from the coming soon page and stay readable.
const OPEN_PAGES = new Set([
  "/privacy",
  "/terms",
  "/accessibility",
  "/shipping-returns",
  "/robots.txt",
  "/sitemap.xml",
  "/favicon.ico",
]);

function underPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** True when a visitor asking for this path should see the coming soon page instead. */
export function isGatedPath(pathname: string): boolean {
  if (OPEN_PAGES.has(pathname)) return false;
  if (OPEN_PREFIXES.some((p) => underPrefix(pathname, p))) return false;
  // Static files from public/ (product photos, logos, the share image).
  if (/\.[a-z0-9]{2,5}$/i.test(pathname)) return false;
  return true;
}
