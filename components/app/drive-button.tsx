"use client";
// «З Google Drive»: показується, лише коли в налаштуваннях сайту є ключі Google.
import { useState } from "react";
import { Cloud } from "lucide-react";
import { cn } from "cn";
import { driveReady, pickFromDrive } from "@/lib/drive";
import { useT, useToast } from "./providers";

export function DriveButton({ onFile, className }: { onFile: (file: File) => void; className?: string }) {
  const t = useT();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!driveReady()) return null;
  return (
    <button
      type="button"
      disabled={busy}
      className={cn(className, "disabled:opacity-60")}
      onClick={async () => {
        setBusy(true);
        try {
          const file = await pickFromDrive();
          if (file) onFile(file);
        } catch {
          toast(t.newNote.driveFail);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Cloud className="size-5 shrink-0" /> {busy ? t.newNote.driveLoading : t.newNote.drive}
    </button>
  );
}
