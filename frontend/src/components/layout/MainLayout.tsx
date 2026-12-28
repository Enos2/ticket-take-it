// ==========================================
// FILE: frontend/src/components/layout/MainLayout.tsx
// PURPOSE: Page frame for the whole site: navigation, banners for each area, content, event extras and footer.
// ==========================================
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
  const user = useAuth((s) => s.user);
  const eventSlug = /^\/events\/([^/]+)$/.exec(pathname)?.[1];

  const paying = /^\/checkout\/(?!complete)/.test(pathname);
  const inAccount = Boolean(user) && pathname.startsWith("/account");
  const inSeller = user?.role === "SELLER" && pathname === "/seller";
  const inAdmin = user?.role === "ADMIN" && !user.twoFactorRequired && pathname.startsWith("/admin");

  // A new screen starts at the top. Back and Forward are left to the browser.
  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Hidden until it receives keyboard focus */}
      <a href="#content" className="sr-only focus:not-sr-only focus:bg-panel focus:p-3 focus:text-fg">
        Skip to content
      </a>
      <SearchShortcut />
      <Navbar />
      <OfflineBanner />
      <EmailBanner />
      <PendingOrderBanner />
      <PaidShareBanner />
      {paying ? <CheckoutSteps /> : null}
      {inAccount ? <NextEventStrip /> : null}
      {inAccount && pathname !== "/account/settings" ? <PhoneNudge /> : null}
      {inAdmin ? <AdminWeek /> : null}
      {inSeller ? <SellerToday /> : null}
      {inSeller ? <SellerChecklist /> : null}
      <main id="content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      {paying ? <CheckoutHelp /> : null}
      {eventSlug ? <EventQuestions key={`q-${eventSlug}`} slug={eventSlug} /> : null}
      {eventSlug ? <ReportEvent key={eventSlug} slug={eventSlug} /> : null}
      {eventSlug ? <StickyTicketBar slug={eventSlug} /> : null}
      <Footer />
      <BackToTop />
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/layout/MainLayout.tsx
// ==========================================