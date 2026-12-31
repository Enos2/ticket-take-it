
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/Footer.tsx
 * STATUS: CINEMATIC REDESIGN - LOGO SIZE AND LAYOUT CORRECTION
 * PURPOSE: Present a compact, structured footer with correctly proportioned branding and navigation.
 * DETAILED EXPLANATION:
 * - Preserves all existing footer destinations and install-app functionality.
 * - Constrains the logo using explicit dimensions.
 * - Reduces excessive vertical space and improves responsive layout.
 */

import { Link } from "react-router-dom";
import InstallAppButton from "./InstallAppButton";

const GROUPS = [
  {
    title: "Discover",
    links: [
      { to: "/events", label: "All events" },
      { to: "/events?free=1", label: "Free events" },
      { to: "/account/saved", label: "Saved events" },
    ],
  },
  {
    title: "Organisers",
    links: [
      { to: "/seller/apply", label: "Sell tickets" },
      { to: "/seller", label: "Organiser dashboard" },
      { to: "/scan", label: "Scan tickets" },
    ],
  },
  {
    title: "Support",
    links: [
      { to: "/help", label: "Help centre" },
      { to: "/refunds", label: "Refunds" },
      { to: "/terms", label: "Terms of service" },
      { to: "/privacy", label: "Privacy policy" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-white/8 bg-panel/60">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.8fr_1fr_1fr_1fr] lg:gap-12">
          <div className="flex flex-col items-start">
            <Link
              to="/"
              aria-label="Ticket Take It home"
              className="inline-flex items-center"
            >
              <img
                src="/logo-full.png"
                alt="Ticket Take It"
                width={900}
                height={550}
                loading="lazy"
                className="block object-contain object-left"
                style={{
                  width: "220px",
                  maxWidth: "100%",
                  height: "auto",
                  maxHeight: "135px",
                }}
              />
            </Link>

            <p className="mt-3 text-sm font-semibold tracking-wide text-fg">
              Your World. Your Moment.
            </p>

            <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
              Discover experiences worth remembering. Find your next event,
              book your tickets and make the moment yours.
            </p>

            <div className="mt-5">
              <InstallAppButton />
            </div>
          </div>

          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-xs font-bold tracking-[0.18em] text-brand uppercase">
                {group.title}
              </h2>

              <ul className="mt-5 space-y-3.5 text-sm">
                {group.links.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="text-muted transition-colors duration-200 hover:text-fg"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} Ticket Take It. All rights reserved.
          </p>

          <p className="tracking-wide">
            Discover. Experience. Remember.
          </p>
        </div>
      </div>
    </footer>
  );
}

/*
 * END OF FILE: frontend/src/components/Footer.tsx
 */
