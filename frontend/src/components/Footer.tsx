// ==========================================
// FILE: frontend/src/components/Footer.tsx
// PURPOSE: Page footer: the logo, install button and grouped links.
// ==========================================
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
      { to: "/help", label: "Help" },
      { to: "/refunds", label: "Refunds" },
      { to: "/terms", label: "Terms" },
      { to: "/privacy", label: "Privacy" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-panel/40">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <div className="flex flex-col items-start gap-3">
            <img src="/logo-full.png" alt="Ticket Take It" width={900} height={550} loading="lazy" className="h-20 w-auto" />
            <p className="text-sm font-semibold text-fg">Your World. Your Moment.</p>
            <InstallAppButton />
          </div>

          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-xs font-bold tracking-widest text-gold uppercase">{group.title}</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {group.links.map((item) => (
                  <li key={item.to}>
                    <Link to={item.to} className="text-muted transition-colors hover:text-fg">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="mt-10 border-t border-line pt-6 text-xs text-muted">
          © {new Date().getFullYear()} Ticket Take It. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/Footer.tsx
// ==========================================