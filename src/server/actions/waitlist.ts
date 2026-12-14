"use server";

import { z } from "zod";

import { emailField } from "@/lib/schemas/auth";
import { db } from "@/server/db";
import { sendEmail } from "@/server/email";
import { enforceRateLimit } from "@/server/rate-limit";
import { joinWaitlist, waitlistCsv } from "@/server/services/waitlist";

import { adminAction, publicAction } from "./safe-action";

/** Coming soon page signup. Same response whether or not the address was already on the list. */
export const joinWaitlistAction = publicAction(z.object({ email: emailField }), async (input) => {
  await enforceRateLimit("newsletter");
  await joinWaitlist(db, sendEmail, input.email);
  return { ok: true };
});

export const exportWaitlistAction = adminAction("settings.manage", z.object({}), async () => ({
  filename: `rera-waitlist-${new Date().toISOString().slice(0, 10)}.csv`,
  csv: await waitlistCsv(db),
}));
