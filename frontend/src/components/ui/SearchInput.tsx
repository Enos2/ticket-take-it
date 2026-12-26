// ==========================================
// FILE: frontend/src/components/ui/SearchInput.tsx
// PURPOSE: A labelled search box.
// ==========================================
import { useId } from "react";
import { Search } from "lucide-react";

interface SearchInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export default function SearchInput({ label, value, onChange, placeholder }: SearchInputProps) {
  const id = useId();

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-fg">
        {label}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-gold" aria-hidden="true" />
        <input
          id={id}
          type="search"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-full rounded-full border border-line bg-panel pr-4 pl-11 text-sm text-fg placeholder:text-muted/70 focus:border-gold focus:ring-4 focus:ring-gold/15 focus:outline-none"
        />
      </div>
    </div>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/ui/SearchInput.tsx
// ==========================================
