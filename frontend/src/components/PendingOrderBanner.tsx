// ==========================================
// FILE: frontend/src/components/PendingOrderBanner.tsx
// PURPOSE: Reminds a signed-in buyer about held tickets that are not paid for yet.
// ==========================================
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../lib/authStore";
import { isUnpaid } from "../lib/orders";
import type { Order } from "../lib/types";

export default function PendingOrderBanner() {
  const user = useAuth((s) => s.user);
  const { pathname } = useLocation();
  const [now, setNow] = useState(() => Date.now());

  const query = useQuery({
    queryKey: ["my-orders"],
    queryFn: () => api.get<Order[]>("/orders/my-orders"),
    enabled: Boolean(user),
  });

  const order = user
    ? query.data?.find((o) => isUnpaid(o.status) && o.reservationExpiresAt && new Date(o.reservationExpiresAt).getTime() > now)
    : undefined;
  const held = Boolean(order);

  // Tick only while there is something to count down.
  useEffect(() => {
    if (!held) return;
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [held]);

  // Not needed on the pages where they are already paying.
  if (!order?.reservationExpiresAt || pathname.startsWith("/checkout") || pathname.startsWith("/account/orders")) return null;

  const minutes = Math.max(1, Math.ceil((new Date(order.reservationExpiresAt).getTime() - now) / 60_000));

  return (
    <p role="status" className="border-b border-gold/40 bg-gold/10 px-4 py-2 text-center text-sm text-fg">
      Your tickets are held for about {minutes} more {minutes === 1 ? "minute" : "minutes"}.{" "}
      <Link to={`/account/orders/${order.id}`} className="font-semibold text-gold underline">
        Complete payment
      </Link>
    </p>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/PendingOrderBanner.tsx
// ==========================================