/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/AuthShell.tsx
 * STATUS: CINEMATIC 2.2 REDESIGN
 * PURPOSE: Shared visual layout for authentication pages.
 * DETAILED EXPLANATION:
 * - Establishes the Entry Portal-inspired authentication experience.
 * - Uses the midnight, charcoal and electric coral brand palette.
 * - Presents platform benefits alongside authentication forms on desktop.
 * - Keeps authentication forms readable and accessible on smaller screens.
 * - Does not change authentication logic or route behaviour.
 */

import type { ReactNode } from "react";
import { BadgeCheck, QrCode, ShieldCheck, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

const POINTS = [
  {
    icon: QrCode,
    title: "Your tickets, together",
    description: "Keep bookings and entry QR codes in one place.",
  },
  {
    icon: ShieldCheck,
    title: "Payments you can trust",
    description: "Pay securely using supported card and M-Pesa options.",
  },
  {
    icon: BadgeCheck,
    title: "Experiences worth finding",
    description: "Discover events and follow the organisers you like.",
  },
];

export default function AuthShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className="relative isolate min-h-[calc(100vh-5rem)] overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/4 -z-10 size-136 rounded-full bg-brand/10 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-0 -z-10 size-112 rounded-full bg-slate-500/10 blur-[120px]"
      />

      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-16">
        <aside className="relative hidden min-h-150 overflow-hidden rounded-4xl border border-white/10 bg-panel lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_15%,rgba(255,96,61,0.22),transparent_48%),radial-gradient(ellipse_at_85%_85%,rgba(133,139,152,0.13),transparent_45%),linear-gradient(145deg,#171B24,#0B0D12)]"
          />

          <div
            aria-hidden="true"
            className="absolute -right-20 top-24 size-80 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="absolute -right-10 top-34 size-60 rounded-full border border-brand/20"
          />
          <div
            aria-hidden="true"
            className="absolute right-12 top-48 size-36 rounded-full border border-white/10"
          />

          <div className="relative z-10">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand text-ink shadow-lg shadow-brand/20">
                <span className="relative block h-5 w-4 border-2 border-ink">
                  <span className="absolute top-0 right-0 h-full w-1.5 bg-ink" />
                </span>
              </span>
              <span className="text-sm font-black tracking-[0.18em] text-fg">
                TICKET TAKE IT
              </span>
            </Link>

            <p className="mt-20 max-w-lg text-xs font-bold tracking-[0.25em] text-brand uppercase">
              Your next experience begins here
            </p>

            <h2 className="mt-5 max-w-xl text-5xl leading-[1.04] font-black tracking-[-0.055em] text-fg xl:text-6xl">
              Your World.
              <span className="mt-2 block text-brand">Your Moment.</span>
            </h2>

            <p className="mt-6 max-w-md text-base leading-8 text-white/60">
              Find the events worth remembering. Get your tickets. Show up for
              the moments that matter.
            </p>
          </div>

          <div className="relative z-10 mt-12 space-y-5">
            {POINTS.map(({ icon: Icon, title: pointTitle, description }) => (
              <div key={pointTitle} className="flex items-center gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-brand">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-bold text-fg">{pointTitle}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {description}
                  </p>
                </div>
              </div>
            ))}

            <Link
              to="/events"
              className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-fg transition-colors hover:text-brand"
            >
              Explore upcoming events
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-10 right-10 size-28 rounded-full border border-brand/15"
          />
        </aside>

        <section className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand text-ink">
                <span className="relative block h-5 w-4 border-2 border-ink">
                  <span className="absolute top-0 right-0 h-full w-1.5 bg-ink" />
                </span>
              </span>
              <span className="text-sm font-black tracking-[0.16em] text-fg">
                TICKET TAKE IT
              </span>
            </Link>
          </div>

          <div className="mb-7">
            <p className="mb-3 text-xs font-bold tracking-[0.2em] text-brand uppercase">
              Your account
            </p>
            <h1 className="text-3xl leading-tight font-black tracking-tight text-fg sm:text-4xl">
              {title}
            </h1>
            <p className="mt-3 text-sm leading-6 text-muted">{intro}</p>
          </div>

          {children}

          <p className="mt-8 text-center text-xs text-muted">
            By continuing, you agree to use Ticket Take It responsibly and
            securely.
          </p>
        </section>
      </div>
    </main>
  );
}

/*
 * END OF FILE: frontend/src/components/AuthShell.tsx
 */