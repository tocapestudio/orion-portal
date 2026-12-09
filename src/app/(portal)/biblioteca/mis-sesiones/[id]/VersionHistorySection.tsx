"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ResourceVersionRow } from "@/lib/data/resources";
import type { SessionCatalogs } from "../SessionCatalogs";
import VersionHistoryPanel from "./VersionHistoryPanel";

/**
 * Botón "Historial de versiones" + panel desplegable - mismo criterio
 * que VersionHistorySection de fichas: visible tanto en sesiones
 * editables como de solo lectura, `canRecover` decide aparte si se
 * ofrece "Recuperar esta versión".
 */
export default function VersionHistorySection({
  resourceId,
  versions,
  currentVersionId,
  catalogs,
  canRecover,
}: {
  resourceId: string;
  versions: ResourceVersionRow[];
  currentVersionId: string | null;
  catalogs: SessionCatalogs;
  canRecover: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
      >
        {open ? "Ocultar historial de versiones" : "Historial de versiones"}
      </button>

      {confirmation && <p className="rounded-lg bg-orion-pistachio-100 px-3 py-2 text-sm text-orion-navy-700">{confirmation}</p>}

      {open && (
        <VersionHistoryPanel
          resourceId={resourceId}
          versions={versions}
          currentVersionId={currentVersionId}
          catalogs={catalogs}
          canRecover={canRecover}
          onRestored={() => {
            setConfirmation("Versión recuperada como nueva versión actual.");
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
