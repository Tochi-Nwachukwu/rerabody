"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

/**
 * The scrolling announcement strip. Moving content needs a way to pause it (WCAG 2.2.2),
 * so there is a pause button; it also pauses on hover and does not move at all when the
 * visitor prefers reduced motion. Screen readers get the list from the parent instead.
 */
export function TickerTrack({ items }: { items: string[] }) {
  const [paused, setPaused] = useState(false);
  const doubled = [...items, ...items];
  return (
    <div className="relative">
      <div
        aria-hidden
        className="flex w-max animate-[ticker_30s_linear_infinite] gap-10 whitespace-nowrap hover:[animation-play-state:paused] motion-reduce:animate-none"
        style={paused ? { animationPlayState: "paused" } : undefined}
      >
        {doubled.map((t, i) => (
          <span key={i} className="text-sm tracking-wide uppercase">
            {t} <span className="ml-10">✦</span>
          </span>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? "Play announcements" : "Pause announcements"}
        aria-pressed={paused}
        className={cn(
          "bg-primary text-primary-foreground absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-current/40",
          "focus-visible:ring-ring focus-visible:ring-offset-primary focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
          "motion-reduce:hidden",
        )}
      >
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
      </button>
    </div>
  );
}
