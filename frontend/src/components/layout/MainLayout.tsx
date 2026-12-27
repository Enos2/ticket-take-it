// ==========================================
// FILE: frontend/src/components/layout/MainLayout.tsx
// PURPOSE: Page frame for the public site: skip link, navigation, banners, checkout steps, content, event reporting, footer and back to top.
// ==========================================
import { useEffect } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import BackToTop from "../BackToTop";
import CheckoutSteps from "../CheckoutSteps";
import EmailBanner from "../EmailBanner";
import Footer from "../Footer";
import Navbar from "../Navbar";
import OfflineBanner from "../OfflineBanner";
import PaidShareBanner from "../PaidShareBanner";
import PendingOrderBanner from "../PendingOrderBanner";
import ReportEvent from "../ReportEvent";

export default function MainLayout() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const eventSlug = /^\/events\/([^/]+)$/.exec(pathname)?.[1];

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
      <Navbar />
      <OfflineBanner />
      <EmailBanner />
      <PendingOrderBanner />
      <PaidShareBanner />
      {/^\/checkout\/(?!complete)/.test(pathname) ? <CheckoutSteps /> : null}
      <main id="content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      {eventSlug ? <ReportEvent key={eventSlug} slug={eventSlug} /> : null}
      <Footer />
      <BackToTop />
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/layout/MainLayout.tsx
// ==========================================