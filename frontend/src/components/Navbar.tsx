
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/Navbar.tsx
 * STATUS: CINEMATIC REDESIGN - LOGO SIZE CORRECTION
 * PURPOSE: Provide a compact, responsive navigation bar with correctly proportioned brand assets.
 * DETAILED EXPLANATION:
 * - Preserves authentication, role-based navigation and notification functionality.
 * - Preserves mobile navigation and sign-out behaviour.
 * - Controls logo dimensions directly to prevent global image styles from enlarging them.
 */

import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { LogOut, Menu, X } from "lucide-react";
import { cx } from "../lib/cx";
import { useAuth } from "../lib/authStore";
import NotificationBell from "./NotificationBell";
import Button from "./ui/Button";
import { buttonClasses } from "./ui/styles";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cx(
    "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
    isActive
      ? "bg-brand/10 text-brand"
      : "text-muted hover:bg-white/[0.04] hover:text-fg",
  );

export default function Navbar() {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const firstName = user?.fullName.split(" ")[0];

  const roleLink =
    user?.role === "ADMIN"
      ? { to: "/admin", label: "Admin" }
      : user?.role === "SELLER"
        ? { to: "/seller", label: "Seller dashboard" }
        : user?.role === "USER"
          ? { to: "/seller/apply", label: "Sell tickets" }
          : null;

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-ink/90 shadow-lg shadow-black/10 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={close}
          className="flex min-w-0 shrink-0 items-center gap-2.5"
          aria-label="Ticket Take It, home"
        >
          <span
            className="relative block h-9 w-10 shrink-0 overflow-hidden"
            aria-hidden="true"
          >
            <img
              src="/logo-icon.png"
              alt=""
              width={512}
              height={512}
              className="absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
              style={{ width: "112%", height: "auto" }}
            />
          </span>

          <img
            src="/logo-wordmark.png"
            alt="Ticket Take It"
            width={720}
            height={75}
            className="block w-auto object-contain"
            style={{
              height: "22px",
              maxHeight: "22px",
              maxWidth: "190px",
              width: "auto",
            }}
          />
        </Link>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Main navigation"
        >
          <NavLink to="/events" className={linkClass}>
            Explore
          </NavLink>

          {user && user.role !== "ADMIN" ? (
            <NavLink to="/account/tickets" className={linkClass}>
              My tickets
            </NavLink>
          ) : null}

          {roleLink ? (
            <NavLink to={roleLink.to} className={linkClass}>
              {roleLink.label}
            </NavLink>
          ) : null}
        </nav>

        {user ? (
          <div className="ml-auto md:order-last md:ml-0">
            <NotificationBell key={user.id} userId={user.id} />
          </div>
        ) : null}

        <div className="hidden items-center gap-4 md:flex">
          {user ? (
            <>
              <span className="text-sm text-muted">
                Welcome back,{" "}
                <span className="font-semibold text-fg">{firstName}</span>
              </span>

              <Button
                variant="ghost"
                size="sm"
                icon={<LogOut className="size-4" aria-hidden="true" />}
                onClick={() => void logout()}
              >
                Sign out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" className={buttonClasses("ghost", "sm")}>
                Sign in
              </Link>
              <Link to="/register" className={buttonClasses("primary", "sm")}>
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line text-muted transition-colors hover:border-brand/50 hover:text-fg md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? (
            <X className="size-5" aria-hidden="true" />
          ) : (
            <Menu className="size-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {open ? (
        <div className="border-t border-line bg-panel/95 px-4 pb-5 backdrop-blur-xl md:hidden">
          <nav
            className="flex flex-col gap-1 py-3"
            aria-label="Mobile navigation"
          >
            <NavLink to="/events" className={linkClass} onClick={close}>
              Explore events
            </NavLink>

            {user && user.role !== "ADMIN" ? (
              <>
                <NavLink
                  to="/account/tickets"
                  className={linkClass}
                  onClick={close}
                >
                  My tickets
                </NavLink>

                <NavLink
                  to="/account/orders"
                  className={linkClass}
                  onClick={close}
                >
                  My orders
                </NavLink>
              </>
            ) : null}

            {roleLink ? (
              <NavLink
                to={roleLink.to}
                className={linkClass}
                onClick={close}
              >
                {roleLink.label}
              </NavLink>
            ) : null}
          </nav>

          <div className="flex flex-col gap-2 border-t border-line pt-4">
            {user ? (
              <Button
                variant="secondary"
                icon={<LogOut className="size-4" aria-hidden="true" />}
                onClick={() => {
                  close();
                  void logout();
                }}
              >
                Sign out ({firstName})
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={close}
                  className={buttonClasses("secondary")}
                >
                  Sign in
                </Link>

                <Link
                  to="/register"
                  onClick={close}
                  className={buttonClasses("primary")}
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}

/*
 * END OF FILE: frontend/src/components/Navbar.tsx
 */
