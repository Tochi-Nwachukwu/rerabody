"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { joinWaitlistAction } from "@/server/actions/waitlist";

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  if (state === "done") {
    return (
      <p role="status" className="rounded-lg bg-white/10 px-4 py-3 text-base">
        You&apos;re on the list. Check your inbox for a confirmation, and we&apos;ll email you the
        day we open.
      </p>
    );
  }
  return (
    <form
      className="flex w-full flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("busy");
        const res = await joinWaitlistAction({ email });
        if (res.ok) setState("done");
        else {
          setState("error");
          setMessage(res.error);
        }
      }}
    >
      <label htmlFor="waitlist-email" className="text-sm font-medium">
        Your email address
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="waitlist-email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-describedby="waitlist-note"
          className="h-11 bg-white text-base text-neutral-900 placeholder:text-neutral-500"
        />
        <Button
          type="submit"
          disabled={state === "busy"}
          className="h-11 bg-white px-6 text-base text-neutral-900 hover:bg-white/90 focus-visible:ring-white/60"
        >
          {state === "busy" ? "Joining…" : "Join the waitlist"}
        </Button>
      </div>
      {state === "error" ? (
        <p role="alert" className="rounded bg-red-950/70 px-2 py-1 text-sm text-white">
          {message}
        </p>
      ) : null}
      <p id="waitlist-note" className="text-sm text-white/85">
        One email when we open. Unsubscribe any time.
      </p>
    </form>
  );
}
