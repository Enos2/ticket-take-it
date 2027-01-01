
/*
 * PROJECT: Ticket Take It
 * PATH: frontend/src/components/DownloadTicketButton.tsx
 * STATUS: PURE CONTRAST DOWNLOAD CONTROL
 * PURPOSE: Download an individual ticket or an order PDF.
 * DETAILED EXPLANATION:
 * - Preserves the existing authenticated API blob request.
 * - Preserves saveBlob browser download handling.
 * - Preserves loading and error states.
 * - Uses the electric orange accent for download feedback.
 * - Does not alter ticket PDF endpoints or filenames.
 */

import { useMutation } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { saveBlob } from "../lib/download";
import Button from "./ui/Button";

interface DownloadTicketButtonProps {
  path: string;
  fileName: string;
  label: string;
  variant?: "primary" | "secondary" | "ghost";
}

export default function DownloadTicketButton({
  path,
  fileName,
  label,
  variant = "ghost",
}: DownloadTicketButtonProps) {
  const download = useMutation({
    mutationFn: async () => {
      const file = await api.blob(path);
      saveBlob(file, fileName);
    },
  });

  return (
    <div className="flex flex-col items-center gap-2">
      <Button
        size="sm"
        variant={variant}
        icon={<Download className="size-4" aria-hidden="true" />}
        loading={download.isPending}
        onClick={() => download.mutate()}
      >
        {download.isPending ? "Preparing PDF" : label}
      </Button>

      {download.isError ? (
        <p
          className="max-w-52 text-center text-xs font-medium text-brand"
          role="alert"
        >
          {errorMessage(download.error)}
        </p>
      ) : null}
    </div>
  );
}

/*
 * END OF FILE: frontend/src/components/DownloadTicketButton.tsx
 */
