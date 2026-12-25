// ==========================================
// FILE: frontend/src/components/layout/MainLayout.tsx
// PURPOSE: Page frame for the public site: skip link, navigation, banners, content, footer and back to top.
// ==========================================
import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import BackToTop from "../BackToTop";
import EmailBanner from "../EmailBanner";
import Footer from "../Footer";
import Navbar from "../Navbar";
import OfflineBanner from "../OfflineBanner";
import PaidShareBanner from "../PaidShareBanner";
import PendingOrderBanner from "../PendingOrderBanner";

export default function MainLayout() {
  const { pathname } = useLocation();

  // Every new screen starts at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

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
      <main id="content" tabIndex={-1} className="flex-1 focus:outline-none">
        <Outlet />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/layout/MainLayout.tsx
// ==========================================