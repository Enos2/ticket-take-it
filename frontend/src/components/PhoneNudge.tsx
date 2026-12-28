// ==========================================
// FILE: frontend/src/components/PhoneNudge.tsx
// PURPOSE: Asks buyers without a phone number to add one.
// ==========================================
import { Link } from "react-router-dom";
import { useAuth } from "../lib/authStore";

export default function PhoneNudge() {
  const user = useAuth((s) => s.user);
  if (!user || user.phone) return null;

  return (
    <p className="border-b border-line px-4 py-2 text-center text-sm text-muted">
      Add your phone number and M-Pesa checkout fills it in for you.{" "}
      <Link to="/account/settings" className="font-semibold text-gold underline">
        Add number
      </Link>
    </p>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/PhoneNudge.tsx
// ==========================================