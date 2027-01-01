
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/layout/SellerLayout.tsx
 * STATUS: Dedicated organiser workspace redesign
 * PURPOSE: Give approved sellers a business-focused event management interface.
 * DETAILED EXPLANATION:
 * - Uses a distinct organiser workspace instead of customer account navigation.
 * - Provides navigation to event operations, orders, earnings, tax,
 *   door team and ticket scanning.
 * - Preserves seller application, pending review, rejection and suspension
 *   handling.
 * - Preserves existing seller profile and authentication checks.
 * - Keeps existing seller route destinations and nested page rendering.
 */

import { useState } from "react";
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
} from "react-router-dom";

import {
  Activity,
  Ban,
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  Plus,
  QrCode,
  ReceiptText,
  ScanLine,
  Store,
  Wallet,
} from "lucide-react";

import { cx } from "../../lib/cx";
import { useAuth } from "../../lib/authStore";

import { ApplicantMessages } from "../SellerThread";
import Button from "../ui/Button";
import Card from "../ui/Card";
import EmptyState from "../ui/EmptyState";
import { buttonClasses } from "../ui/styles";

const navigation = [
  {
    label: "Workspace",
    items: [
      {
        to: "/seller",
        label: "My events",
        icon: CalendarDays,
        end: true,
      },
      {
        to: "/seller/events/new",
        label: "Create event",
        icon: Plus,
      },
    ],
  },
  {
    label: "Business operations",
    items: [
      {
        to: "/seller/orders",
        label: "Orders",
        icon: ReceiptText,
      },
      {
        to: "/seller/earnings",
        label: "Earnings",
        icon: Wallet,
      },
      {
        to: "/seller/tax",
        label: "Tax records",
        icon: FileText,
      },
      {
        to: "/seller/door",
        label: "Door team",
        icon: ScanLine,
      },
      {
        to: "/scan",
        label: "Scan tickets",
        icon: QrCode,
      },
    ],
  },
];

function SellerNavigation({
  mobile = false,
}: {
  mobile?: boolean;
}) {
  return (
    <nav
      aria-label="Seller workspace navigation"
      className={
        mobile
          ? "flex gap-2 overflow-x-auto pb-2"
          : "space-y-7"
      }
    >
      {navigation.map((group) => (
        <div key={group.label} className={mobile ? "contents" : ""}>
          {!mobile ? (
            <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
              {group.label}
            </p>
          ) : null}

          <div className={mobile ? "flex gap-2" : "space-y-1"}>
            {group.items.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cx(
                      "group flex shrink-0 items-center gap-3 border text-sm font-semibold transition-colors",
                      mobile
                        ? "rounded-lg px-3 py-2.5"
                        : "w-full rounded-lg px-3 py-3",
                      isActive
                        ? "border-[#FF5A1F]/40 bg-[#FF5A1F] text-black"
                        : "border-transparent text-white/60 hover:border-white/10 hover:bg-white/4 hover:text-white",
                    )
                  }
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {!mobile ? (
                    <ChevronRight
                      className="ml-auto size-4 opacity-0 transition-opacity group-hover:opacity-60"
                      aria-hidden="true"
                    />
                  ) : null}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export default function SellerLayout() {
  const user = useAuth((state) => state.user);
  const reloadUser = useAuth((state) => state.reloadUser);
  const [checking, setChecking] = useState(false);

  if (!user) return null;

  if (user.role === "ADMIN") {
    return (
      <div className="min-h-screen bg-black px-4 py-16 text-white sm:px-6">
        <div className="mx-auto max-w-3xl">
          <EmptyState
            icon={<Store className="size-6" aria-hidden="true" />}
            title="Seller workspace unavailable"
            text="Administrators manage sellers and events from the separate administration control centre."
            action={
              <Link
                to="/admin"
                className={buttonClasses("primary")}
              >
                Open admin control centre
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const profile = user.sellerProfile;

  if (!profile) {
    return <Navigate to="/seller/apply" replace />;
  }

  if (profile.status === "PENDING") {
    return (
      <div className="min-h-screen bg-black px-4 py-12 text-white sm:px-6">
        <div className="mx-auto max-w-xl">
          <div className="mb-8 border-b border-white/10 pb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
              Ticket Take It · Seller onboarding
            </p>
            <h1 className="mt-3 text-3xl font-black">
              Seller application
            </h1>
          </div>

          <Card className="border border-white/10 bg-black p-7">
            <Clock
              className="size-10 text-[#FF5A1F]"
              aria-hidden="true"
            />

            <h2 className="mt-5 text-2xl font-black text-white">
              Your application is under review
            </h2>

            <p className="mt-3 text-sm leading-6 text-white/60">
              Thank you for applying as{" "}
              <span className="font-bold text-white">
                {profile.businessName}
              </span>
              . We review seller applications before businesses can
              publish events. You will receive an email when a decision
              has been made.
            </p>

            <Button
              variant="secondary"
              className="mt-6"
              loading={checking}
              onClick={async () => {
                setChecking(true);

                try {
                  await reloadUser();
                } finally {
                  setChecking(false);
                }
              }}
            >
              Check application status
            </Button>

            <div className="mt-7 border-t border-white/10 pt-6">
              <ApplicantMessages />
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (
    profile.status === "REJECTED" ||
    profile.status === "SUSPENDED"
  ) {
    return (
      <div className="min-h-screen bg-black px-4 py-16 text-white sm:px-6">
        <div className="mx-auto max-w-xl">
          <Card className="border border-white/10 bg-black p-8">
            <Ban
              className="size-10 text-[#FF5A1F]"
              aria-hidden="true"
            />

            <h1 className="mt-5 text-2xl font-black text-white">
              {profile.status === "REJECTED"
                ? "Application not approved"
                : "Seller account suspended"}
            </h1>

            <p className="mt-3 text-sm leading-6 text-white/60">
              {profile.status === "REJECTED"
                ? "We could not approve this seller application at this time."
                : "Event creation and management are unavailable while this seller account is suspended."}{" "}
              Contact the Ticket Take It team if you believe this
              decision is incorrect.
            </p>

            <Link
              to="/"
              className={`${buttonClasses("secondary")} mt-6`}
            >
              Return to Ticket Take It
            </Link>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-white/10 bg-black">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <Link
            to="/seller"
            className="flex min-w-0 items-center gap-3"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#FF5A1F] text-black">
              <Store className="size-5" aria-hidden="true" />
            </span>

            <span className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
                Ticket Take It
              </span>
              <span className="block truncate text-lg font-black text-white">
                Organiser workspace
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-3 sm:flex">
            <div className="text-right">
              <p className="text-xs text-white/40">
                Business account
              </p>
              <p className="max-w-56 truncate text-sm font-bold text-white">
                {profile.businessName}
              </p>
            </div>

            <span className="rounded-full border border-[#FF5A1F]/40 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FF5A1F]">
              Seller
            </span>
          </div>

          <Link
            to="/"
            className="text-xs font-semibold text-white/50 transition-colors hover:text-[#FF5A1F]"
          >
            View public site
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden border-r border-white/10 px-5 py-8 lg:block">
          <div className="mb-8 rounded-xl border border-white/10 bg-white/3 p-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/35">
              Business profile
            </p>
            <p className="mt-2 wrap-break-word text-sm font-bold text-white">
              {profile.businessName}
            </p>
            <p className="mt-2 flex items-center gap-2 text-xs text-[#FF5A1F]">
              <Activity className="size-3.5" aria-hidden="true" />
              Seller workspace
            </p>
          </div>

          <SellerNavigation />
        </aside>

        <div className="min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-9">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF5A1F]">
                Business operations
              </p>
              <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
                {profile.businessName}
              </h1>
              <p className="mt-1 text-sm text-white/45">
                Manage your events, sales and attendees.
              </p>
            </div>

            <Link
              to="/seller/events/new"
              className={buttonClasses("primary")}
            >
              <Plus className="size-4" aria-hidden="true" />
              Create event
            </Link>
          </div>

          <div className="mb-7 lg:hidden">
            <SellerNavigation mobile />
          </div>

          <div className="min-w-0">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

/*
 * END OF FILE: frontend/src/components/layout/SellerLayout.tsx
 */
