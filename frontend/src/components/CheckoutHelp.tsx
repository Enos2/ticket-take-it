// ==========================================
// FILE: frontend/src/components/CheckoutHelp.tsx
// PURPOSE: Quick answers for a buyer whose payment is not going through.
// ==========================================
import { Link } from "react-router-dom";

export default function CheckoutHelp() {
  return (
    <details className="mx-auto w-full max-w-5xl px-4 pb-6 text-sm text-muted sm:px-6">
      <summary className="cursor-pointer font-semibold text-gold">Having trouble paying?</summary>
      <ul className="mt-3 list-disc space-y-1.5 pl-5">
        <li>M-Pesa prompt missing: check the number, unlock your phone, wait a minute, then try again.</li>
        <li>Card refused: ask your bank whether online payments are allowed, or choose another method.</li>
        <li>Money taken but no tickets: don’t pay again. Keep your order reference and contact us.</li>
      </ul>
      <Link to="/help" className="mt-3 inline-block underline">
        More help
      </Link>
    </details>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/CheckoutHelp.tsx
// ==========================================