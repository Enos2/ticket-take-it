// ==========================================
// FILE: frontend/src/components/PromoCodeInput.tsx
// PURPOSE: A promo code box for the ticket picker. Checks the code and shows what it takes off. Nothing is used up until the order is placed.
// ==========================================
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Tag, X } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { formatMoney } from "../lib/format";
import type { PromoCheck } from "../lib/promos";
import Button from "./ui/Button";
import { Field } from "./ui/Field";

interface Props {
  eventId: string;
  items: { ticketTypeId: string; quantity: number }[];
  applied: PromoCheck | null;
  onApplied: (check: PromoCheck) => void;
  onCleared: () => void;
}

export default function PromoCodeInput({ eventId, items, applied, onApplied, onCleared }: Props) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const check = useMutation({
    mutationFn: (value: string) => api.post<PromoCheck>(`/events/${eventId}/promos/check`, { code: value, items }),
    onSuccess: (result) => {
      setError(null);
      setCode("");
      onApplied(result);
    },
    onError: (err) => setError(errorMessage(err)),
  });

  if (applied) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-ok/40 bg-ok/10 px-3.5 py-2.5 text-sm">
        <span className="flex items-center gap-2 text-fg">
          <Tag className="size-4 text-ok" aria-hidden="true" />
          <span>
            <span className="font-semibold">{applied.code}</span> takes off {formatMoney(applied.discountCents, applied.currency)}
          </span>
        </span>
        <button type="button" onClick={onCleared} aria-label="Remove promo code" className="text-muted transition-colors hover:text-fg">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  function submit() {
    const value = code.trim();
    if (!value) return;
    setError(null);
    check.mutate(value);
  }

  return (
    <div>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field
            label="Promo code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Have a code?"
            maxLength={32}
            autoComplete="off"
            error={error ?? undefined}
          />
        </div>
        <Button variant="secondary" loading={check.isPending} disabled={code.trim() === ""} onClick={submit}>
          Apply
        </Button>
      </div>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/PromoCodeInput.tsx
// ==========================================