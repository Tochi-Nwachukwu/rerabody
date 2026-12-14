import { Heading, Text } from "@react-email/components";

import { STORE_NAME } from "@/lib/site";

import { EmailLayout, heading, mutedText, text } from "./components/layout";

/** To the store (Settings → Coming soon → notify email) for every new waitlist signup. */
export function WaitlistJoined({
  email,
  joinedAt,
  total,
}: {
  email: string;
  joinedAt: string;
  total: number;
}) {
  return (
    <EmailLayout preview={`${email} joined the waitlist`}>
      <Heading style={heading}>New waitlist signup</Heading>
      <Text style={text}>
        <strong>{email}</strong> joined the {STORE_NAME} waitlist on {joinedAt}.
      </Text>
      <Text style={mutedText}>
        {total === 1 ? "1 person is" : `${total} people are`} on the waitlist. Download the full
        list from Admin, Settings, Coming soon.
      </Text>
    </EmailLayout>
  );
}
WaitlistJoined.PreviewProps = {
  email: "ada@example.com",
  joinedAt: "14 December 2026",
  total: 12,
};

/** To the person who joined. */
export function WaitlistWelcome({ unsubscribeUrl }: { unsubscribeUrl: string }) {
  return (
    <EmailLayout preview={`You're on the ${STORE_NAME} waitlist`} unsubscribeUrl={unsubscribeUrl}>
      <Heading style={heading}>You&apos;re on the waitlist</Heading>
      <Text style={text}>
        Thank you for joining. We&apos;re getting the body butters and robes ready, and we&apos;ll
        email you the day the store opens.
      </Text>
      <Text style={mutedText}>Until then, we won&apos;t fill your inbox.</Text>
    </EmailLayout>
  );
}
WaitlistWelcome.PreviewProps = { unsubscribeUrl: "http://localhost:3000/unsubscribe" };
