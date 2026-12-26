// ==========================================
// FILE: frontend/src/components/ExportCsvButton.tsx
// PURPOSE: A button that downloads rows as a CSV file.
// ==========================================
import { Download } from "lucide-react";
import { downloadCsv, toCsv } from "../lib/csv";
import Button from "./ui/Button";

interface Props {
  fileName: string;
  headers: string[];
  rows: (string | number)[][];
}

export default function ExportCsvButton({ fileName, headers, rows }: Props) {
  return (
    <Button
      size="sm"
      variant="secondary"
      icon={<Download className="size-4" aria-hidden="true" />}
      disabled={rows.length === 0}
      onClick={() => downloadCsv(fileName, toCsv(headers, rows))}
    >
      Export CSV
    </Button>
  );
}
// ==========================================
// END OF FILE: frontend/src/components/ExportCsvButton.tsx
// ==========================================