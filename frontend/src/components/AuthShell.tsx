// ==========================================
// FILE: frontend/src/components/AuthShell.tsx
// PURPOSE: The two-column frame for sign-in screens: brand panel on large screens, form beside it.
// ==========================================
import type { ReactNode } from "react";
import { BadgeCheck, QrCode, ShieldCheck } from "lucide-react";

const POINTS = [
  { icon: QrCode, text: "Your tickets and QR codes in one place" },
  { icon: ShieldCheck, text: "Pay by card or M-Pesa" },
  { icon: BadgeCheck, text: "Follow organisers and save events" },
];

export default function AuthShell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 py-12 sm:px-6 sm:py-20 lg:grid-cols-2">
      <aside className="hidden rounded-3xl border border-line bg-[radial-gradient(circle_at_20%_15%,rgba(var(--glow-a),0.4),transparent_60%),radial-gradient(circle_at_85%_90%,rgba(var(--glow-b),0.25),transparent_55%)] p-10 lg:block">
        <p className="text-4xl leading-tight font-extrabold text-fg">
          Your World. <span className="block text-brand">Your Moment.</span>
        </p>
        <ul className="mt-8 space-y-4">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm text-fg">
              <Icon className="size-5 shrink-0 text-gold" aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </aside>

      <div className="mx-auto w-full max-w-md">
        <h1 className="text-3xl font-extrabold text-fg">{title}</h1>
        <p className="mt-2 text-sm text-muted">{intro}</p>
        {children}
      </div>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/AuthShell.tsx
// ==========================================