
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/Navbar.tsx
 * STATUS: Pure-contrast public navigation redesign
 * PURPOSE: Provide clear, responsive navigation for visitors and customers.
 * DETAILED EXPLANATION:
 * - Preserves authentication, role-aware navigation and notifications.
 * - Preserves desktop and mobile navigation.
 * - Preserves sign-in, registration and sign-out behaviour.
 * - Preserves existing logo assets and their dimensions.
 * - Uses pure black, white and electric orange.
 * - Seller and admin workspaces retain their separate navigation layouts.
 */

import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { LogOut, Menu, X, ArrowUpRight } from "lucide-react";

import { cx } from "../lib/cx";
import { useAuth } from "../lib/authStore";
import NotificationBell from "./NotificationBell";
import Button from "./ui/Button";
import { buttonClasses } from "./ui/styles";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cx(
    "border-b-2 px-3 py-2.5 text-sm font-bold transition-colors",
    isActive
      ? "border-[#FF5A1F] text-[#FF5A1F]"
      : "border-transparent text-white/65 hover:border-white/30 hover:text-white",
  );

export default function Navbar() {
  const user = useAuth((state) => state.user);
  const logout = useAuth((state) => state.logout);
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const firstName = user?.fullName.split(" ")[0];

  const roleLink =
    user?.role === "ADMIN"
      ? { to: "/admin", label: "Admin" }
      : user?.role === "SELLER"
        ? { to: "/seller", label: "Seller workspace" }
        : user?.role === "USER"
          ? { to: "/seller/apply", label: "Sell tickets" }
          : null;

  return (
    <header className="sticky top-0 z-40 border-b border-white/15 bg-black">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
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
          className="hidden h-full items-center gap-3 md:flex"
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

        <div className="ml-auto flex items-center gap-3 md:ml-0">
          {user ? (
            <NotificationBell key={user.id} userId={user.id} />
          ) : null}

          <div className="hidden items-center gap-4 md:flex">
            {user ? (
              <>
                <span className="text-sm text-white/50">
                  Welcome back,{" "}
                  <span className="font-bold text-white">{firstName}</span>
                </span>

                <Button
                  variant="ghost"
                  size="sm"
                  icon={<LogOut className="size-4" aria-hidden="true" />}
                  onClick={() => void logout()}
                  className="text-white hover:text-[#FF5A1F]"
                >
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-bold text-white/70 transition-colors hover:text-white"
                >
                  Sign in
                </Link>

                <Link
                  to="/register"
                  className={`${buttonClasses("primary", "sm")} gap-2`}
                >
                  Create account
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          className="flex size-10 shrink-0 items-center justify-center border border-white/20 text-white transition-colors hover:border-[#FF5A1F] hover:text-[#FF5A1F] md:hidden"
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
        <div className="border-t border-white/15 bg-black px-4 pb-5 sm:px-6 md:hidden">
          <nav
            className="flex flex-col gap-1 py-4"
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

          <div className="flex flex-col gap-3 border-t border-white/15 pt-4">
            {user ? (
              <Button
                variant="secondary"
                icon={<LogOut className="size-4" aria-hidden="true" />}
                onClick={() => {
                  close();
                  void logout();
                }}
                className="border-white/20 bg-black text-white hover:border-[#FF5A1F]"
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
                  className={`${buttonClasses("primary")} gap-2`}
                >
                  Create account
                  <ArrowUpRight className="size-4" aria-hidden="true" />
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
