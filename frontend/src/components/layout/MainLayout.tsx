
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/layout/MainLayout.tsx
 * STATUS: Separate workspace shell routing
 * PURPOSE: Provide public, customer, seller and administrator page framing.
 * DETAILED EXPLANATION:
 * - Keeps the existing public navigation and footer for public pages.
 * - Keeps customer account pages inside the normal consumer site shell.
 * - Gives seller and admin workspaces their own dedicated layout chrome.
 * - Suppresses consumer navigation, promotional banners and footer inside
 *   seller/admin workspaces.
 * - Preserves checkout assistance, event tools and existing route behaviour.
 */

import { useEffect } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import { useAuth } from "../../lib/authStore";

import AdminWeek from "../AdminWeek";
import BackToTop from "../BackToTop";
import CheckoutHelp from "../CheckoutHelp";
import CheckoutSteps from "../CheckoutSteps";
import EmailBanner from "../EmailBanner";
import EventQuestions from "../EventQuestions";
import Footer from "../Footer";
import Navbar from "../Navbar";
import NextEventStrip from "../NextEventStrip";
import OfflineBanner from "../OfflineBanner";
import PaidShareBanner from "../PaidShareBanner";
import PendingOrderBanner from "../PendingOrderBanner";
import PhoneNudge from "../PhoneNudge";
import ReportEvent from "../ReportEvent";
import SearchShortcut from "../SearchShortcut";
import SellerChecklist from "../SellerChecklist";
import SellerToday from "../SellerToday";
import StickyTicketBar from "../StickyTicketBar";

export default function MainLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const user = useAuth((state) => state.user);

  const eventSlug = /^\/events\/([^/]+)$/.exec(pathname)?.[1];

  const paying = /^\/checkout\/(?!complete)/.test(pathname);

  const inAccount =
    Boolean(user) && pathname.startsWith("/account");

  const isSellerApplication = pathname === "/seller/apply";

  const inSellerWorkspace =
    user?.role === "SELLER" &&
    pathname.startsWith("/seller/") &&
    !isSellerApplication ||
    user?.role === "SELLER" && pathname === "/seller";

  const inAdminWorkspace =
    user?.role === "ADMIN" &&
    !user.twoFactorRequired &&
    pathname.startsWith("/admin");

  const inDedicatedWorkspace =
    inSellerWorkspace || inAdminWorkspace;

  const inSellerDashboard =
    user?.role === "SELLER" &&
    pathname === "/seller";

  useEffect(() => {
    if (navigationType !== "POP") {
      window.scrollTo(0, 0);
    }
  }, [pathname, navigationType]);

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:bg-[#FF5A1F] focus:p-3 focus:text-black"
      >
        Skip to content
      </a>

      {!inDedicatedWorkspace ? (
        <>
          <SearchShortcut />
          <Navbar />
          <OfflineBanner />
          <EmailBanner />
          <PendingOrderBanner />
          <PaidShareBanner />

          {paying ? <CheckoutSteps /> : null}
          {inAccount ? <NextEventStrip /> : null}

          {inAccount && pathname !== "/account/settings" ? (
            <PhoneNudge />
          ) : null}
        </>
      ) : null}

      {inAdminWorkspace ? <AdminWeek /> : null}

      {inSellerDashboard ? (
        <>
          <SellerToday />
          <SellerChecklist />
        </>
      ) : null}

      <main
        id="content"
        tabIndex={-1}
        className="flex-1 bg-black focus:outline-none"
      >
        <Outlet />
      </main>

      {!inDedicatedWorkspace ? (
        <>
          {paying ? <CheckoutHelp /> : null}

          {eventSlug ? (
            <EventQuestions key={`q-${eventSlug}`} slug={eventSlug} />
          ) : null}

          {eventSlug ? (
            <ReportEvent key={eventSlug} slug={eventSlug} />
          ) : null}

          {eventSlug ? (
            <StickyTicketBar slug={eventSlug} />
          ) : null}

          <Footer />
          <BackToTop />
        </>
      ) : null}
    </div>
  );
}

/*
 * END OF FILE: frontend/src/components/layout/MainLayout.tsx
 */
