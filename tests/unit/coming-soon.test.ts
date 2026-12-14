import { beforeEach, describe, expect, it } from "vitest";

import { isGatedPath } from "@/lib/coming-soon";
import { isStaffSession } from "@/server/coming-soon-gate";
import { joinWaitlist, waitlistCount, waitlistCsv } from "@/server/services/waitlist";
import { subscribe } from "@/server/services/newsletter";

import { resetDb, testDb } from "../helpers/db";
import { createRole, createUser } from "../helpers/factories";

describe("coming soon gate", () => {
  it("hides the store but keeps admin, APIs, files, email links and policies open", () => {
    for (const p of ["/", "/shop", "/products/vanilla-body-butter", "/cart", "/checkout", "/login"])
      expect(isGatedPath(p), p).toBe(true);
    for (const p of [
      "/admin",
      "/admin/settings",
      "/api/auth/get-session",
      "/api/webhooks/stripe",
      "/coming-soon",
      "/unsubscribe",
      "/reset-password",
      "/verify-email",
      "/privacy",
      "/accessibility",
      "/robots.txt",
      "/sitemap.xml",
      "/products/vanilla-body-butter.webp",
      "/brand/rera-body-logo.png",
    ])
      expect(isGatedPath(p), p).toBe(false);
  });

  it("does not treat look-alike paths as open", () => {
    expect(isGatedPath("/administrator")).toBe(true);
    expect(isGatedPath("/privacy-old")).toBe(true);
  });
});

type Sent = { template: string; to: string; dedupeKey?: string; props: Record<string, unknown> };

function recorder() {
  const sent: Sent[] = [];
  const send = (async (input: Sent) => {
    // Mirror the real sender: one email per dedupe key.
    if (input.dedupeKey && sent.some((s) => s.dedupeKey === input.dedupeKey))
      return { status: "duplicate" };
    sent.push(input);
    return { status: "sent" };
  }) as unknown as Parameters<typeof joinWaitlist>[1];
  return { sent, send };
}

describe("waitlist", () => {
  beforeEach(resetDb);

  it("adds the address, confirms to them and tells support@rerabody.com by default", async () => {
    const { sent, send } = recorder();
    await joinWaitlist(testDb, send, "  Ada@Example.com ", new Date("2026-12-14T12:00:00Z"));

    const row = await testDb.newsletterSubscriber.findUniqueOrThrow({
      where: { email: "ada@example.com" },
    });
    expect(row.source).toBe("waitlist");
    expect(sent.map((s) => [s.template, s.to])).toEqual([
      ["waitlist-welcome", "ada@example.com"],
      ["waitlist-joined", "support@rerabody.com"],
    ]);
    expect(sent[1].props).toMatchObject({
      email: "ada@example.com",
      joinedAt: "December 14, 2026",
      total: 1,
    });
  });

  it("uses the notify address from settings, and sends nothing when it is empty", async () => {
    await testDb.siteSetting.create({
      data: { key: "comingSoon", value: { notifyEmail: "owner@example.com" } },
    });
    const a = recorder();
    await joinWaitlist(testDb, a.send, "one@example.com");
    expect(a.sent.at(-1)?.to).toBe("owner@example.com");

    await testDb.siteSetting.update({
      where: { key: "comingSoon" },
      data: { value: { notifyEmail: "" } },
    });
    const b = recorder();
    await joinWaitlist(testDb, b.send, "two@example.com");
    expect(b.sent.map((s) => s.template)).toEqual(["waitlist-welcome"]);
  });

  it("joining twice keeps one row and the same dedupe keys", async () => {
    const { sent, send } = recorder();
    await joinWaitlist(testDb, send, "ada@example.com");
    await joinWaitlist(testDb, send, "ada@example.com");
    expect(await waitlistCount(testDb)).toBe(1);
    expect(sent).toHaveLength(2);
  });

  it("tags an existing newsletter subscriber, and lists only waitlist signups in the CSV", async () => {
    await subscribe(testDb, "news@example.com");
    await subscribe(testDb, "both@example.com");
    const { send } = recorder();
    await joinWaitlist(testDb, send, "both@example.com", new Date("2026-12-14T12:00:00Z"));

    expect(await waitlistCount(testDb)).toBe(1);
    const csv = await waitlistCsv(testDb);
    expect(csv.split("\r\n")[0]).toBe("email,joined");
    expect(csv).toContain("both@example.com,");
    expect(csv).not.toContain("news@example.com");
  });
});

describe("staff pass the gate", () => {
  beforeEach(resetDb);

  async function sessionFor(user: { id: string }, expiresInMs = 60_000) {
    const token = `tok${Math.random().toString(36).slice(2)}`;
    await testDb.session.create({
      data: { token, userId: user.id, expiresAt: new Date(Date.now() + expiresInMs) },
    });
    return `${token}.c2lnbmF0dXJl`; // "<token>.<signature>", as Better Auth sets it
  }

  it("lets active staff through and keeps customers, expired and unknown sessions out", async () => {
    const role = await createRole("Owner");
    const staff = await createUser({ roleId: role.id, email: "staff@example.com" });
    const gone = await createUser({
      roleId: role.id,
      status: "DEACTIVATED",
      email: "gone@example.com",
    });
    const customer = await createUser({ email: "shopper@example.com" });

    expect(await isStaffSession(await sessionFor(staff), testDb)).toBe(true);
    expect(await isStaffSession(encodeURIComponent(await sessionFor(staff)), testDb)).toBe(true);
    expect(await isStaffSession(await sessionFor(customer), testDb)).toBe(false);
    expect(await isStaffSession(await sessionFor(gone), testDb)).toBe(false);
    expect(await isStaffSession(await sessionFor(staff, -1000), testDb)).toBe(false);
    expect(await isStaffSession("nope.sig", testDb)).toBe(false);
    expect(await isStaffSession(null, testDb)).toBe(false);
  });
});
