import "server-only";

import { parseSetting } from "@/lib/settings";
import type { PrismaClient } from "@/generated/prisma/client";
import { db } from "@/server/db";

/** How long one server instance trusts its copy of the switch. Saving in the admin applies within this. */
const TTL_MS = 15_000;
let cached: { at: number; enabled: boolean } | undefined;

/** Whether coming soon mode is on. Read by the proxy on every storefront request, so it is cached briefly. */
export async function comingSoonEnabled(): Promise<boolean> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.enabled;
  try {
    const row = await db.siteSetting.findUnique({ where: { key: "comingSoon" } });
    const enabled = parseSetting("comingSoon", row?.value).enabled;
    cached = { at: Date.now(), enabled };
    return enabled;
  } catch (error) {
    // If the database is unreachable the store cannot render either; do not hide it behind the gate.
    console.error("coming soon: could not read the setting", error);
    return false;
  }
}

/**
 * Signed-in, active staff see the real store while it is closed to visitors.
 * Takes the Better Auth session cookie ("<token>.<signature>") and looks the token up directly:
 * the full auth handler cannot run inside the proxy. The token is a random secret, so a match
 * on an unexpired session is enough to identify the user.
 */
export async function isStaffSession(
  cookieValue: string | null,
  prisma: PrismaClient = db,
): Promise<boolean> {
  if (!cookieValue) return false;
  const token = decodeURIComponent(cookieValue).split(".")[0];
  if (!token) return false;
  try {
    const session = await prisma.session.findUnique({
      where: { token },
      select: { expiresAt: true, user: { select: { roleId: true, status: true } } },
    });
    return Boolean(
      session &&
      session.expiresAt > new Date() &&
      session.user.roleId &&
      session.user.status !== "DEACTIVATED",
    );
  } catch (error) {
    console.error("coming soon: could not check the session", error);
    return false;
  }
}
