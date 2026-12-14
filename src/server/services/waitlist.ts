import type { PrismaClient } from "@/generated/prisma/client";
import { parseSetting } from "@/lib/settings";
import type { sendEmail as SendEmail } from "@/server/email";
import { unsubscribeUrl } from "@/server/notifications/newsletter";

import { subscribe } from "./newsletter";
import { toCsv } from "./reports";

export async function waitlistCount(prisma: PrismaClient) {
  return prisma.newsletterSubscriber.count({ where: { source: "waitlist", status: "SUBSCRIBED" } });
}

/**
 * Adds the address to the waitlist (a newsletter subscriber tagged "waitlist"), confirms to them
 * and tells the store. Both emails are deduplicated per subscriber, so joining twice sends nothing.
 */
export async function joinWaitlist(
  prisma: PrismaClient,
  send: typeof SendEmail,
  email: string,
  now = new Date(),
) {
  const { subscriber } = await subscribe(prisma, email, "waitlist");
  const settingRow = await prisma.siteSetting.findUnique({ where: { key: "comingSoon" } });
  const notifyEmail = parseSetting("comingSoon", settingRow?.value).notifyEmail;

  await send({
    template: "waitlist-welcome",
    to: subscriber.email,
    dedupeKey: `waitlist:${subscriber.id}`,
    props: { unsubscribeUrl: unsubscribeUrl(subscriber.id) },
  });
  if (notifyEmail) {
    await send({
      template: "waitlist-joined",
      to: notifyEmail,
      dedupeKey: `waitlist-joined:${subscriber.id}`,
      props: {
        email: subscriber.email,
        joinedAt: now.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" }),
        total: await waitlistCount(prisma),
      },
    });
  }
  return subscriber;
}

export async function waitlistCsv(prisma: PrismaClient) {
  const rows = await prisma.newsletterSubscriber.findMany({
    where: { source: "waitlist", status: "SUBSCRIBED" },
    orderBy: { createdAt: "asc" },
    select: { email: true, createdAt: true },
  });
  return toCsv(
    ["email", "joined"],
    rows.map((r) => [r.email, r.createdAt.toISOString().slice(0, 10)]),
  );
}
