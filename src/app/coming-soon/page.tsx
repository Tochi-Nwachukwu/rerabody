import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { WaitlistForm } from "@/components/store/waitlist-form";
import { SITE_DESCRIPTION, SITE_TITLE, shareMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/server/queries/settings";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const title = settings.seo.defaultTitle || SITE_TITLE;
  const description = settings.seo.defaultDescription || SITE_DESCRIPTION;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    ...shareMetadata({ title, description, url: "/" }),
  };
}

/** Shown in place of the store while Settings → Coming soon is on (see src/proxy.ts). */
export default async function ComingSoonPage() {
  const settings = await getSiteSettings();
  const { heading, message } = settings.comingSoon;
  const instagram = settings.social.instagram;

  return (
    <main id="main" className="relative isolate flex min-h-dvh flex-1 flex-col text-white">
      <Image
        src="/marketing/rera-body-butters.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-center"
      />
      {/* Darkens the photo so the text keeps at least 4.5:1 contrast everywhere. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/60" />

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-8 px-5 py-14 text-center">
        <Image
          src="/brand/rera-body-logo-light.png"
          alt={settings.store.name}
          width={1545}
          height={549}
          priority
          className="h-16 w-auto sm:h-20"
        />
        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium tracking-[0.2em] uppercase">Opening soon</p>
          <h1 className="font-serif text-4xl leading-tight font-medium text-balance sm:text-5xl">
            {heading}
          </h1>
          <p className="text-base leading-relaxed text-pretty text-white/90 sm:text-lg">
            {message}
          </p>
        </div>
        <div className="w-full text-left">
          <WaitlistForm />
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-5 pb-6 text-sm text-white/85">
        {instagram ? (
          <a href={instagram} className="underline-offset-4 hover:underline" rel="noopener">
            Instagram
          </a>
        ) : null}
        <a href="mailto:support@rerabody.com" className="underline-offset-4 hover:underline">
          support@rerabody.com
        </a>
        <Link href="/privacy" className="underline-offset-4 hover:underline">
          Privacy
        </Link>
        <Link href="/accessibility" className="underline-offset-4 hover:underline">
          Accessibility
        </Link>
      </footer>
    </main>
  );
}
