"use client";

import { useState, useTransition } from "react";
import type { ResourceVersionRow } from "@/lib/data/resources";
import { resolveSessionContent } from "@/lib/validation/sessionContent";
import { assignVersionNumbers, isCurrentVersion, formatShortDate } from "../versionHistory";
import { restoreSessionVersion } from "../actions";
import { retryOnStaleSession, isStaleSessionResult } from "@/lib/retryOnStaleSession";
import { ReadOnlyView } from "./SessionDetailClient";
import VersionCompareView from "./VersionCompareView";
import type { SessionCatalogs } from "../SessionCatalogs";

function VersionRow({
  resourceId,
  versionId,
  versionNumber,
  createdAt,
  content,
  catalogs,
  current,
  canRecover,
  selected,
  onToggleCompare,
  onRestored,
}: {
  resourceId: string;
  versionId: string;
  versionNumber: number;
  createdAt: string;
  content: unknown;
  catalogs: SessionCatalogs;
  current: boolean;
  canRecover: boolean;
  selected: boolean;
  onToggleCompare: () => void;
  onRestored: () => void;
}) {
  const [previewing, setPreviewing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [restoring, startRestoring] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const parsedContent = resolveSessionContent(content);

  return (
    <div className="rounded-lg border border-orion-navy-100 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggleCompare}
            aria-label={`Seleccionar versión ${versionNumber} para comparar`}
            className="h-4 w-4 rounded border-orion-navy-300 text-orion-navy-700"
          />
          <span className="text-sm font-medium text-orion-navy-900">Versión {versionNumber}</span>
          <span className="text-xs text-orion-navy-400">{formatShortDate(createdAt)}</span>
          {current && (
            <span className="rounded-full bg-orion-pistachio-200 px-2 py-0.5 text-xs text-orion-navy-700">
              Versión actual
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPreviewing((v) => !v)}
            className="rounded-lg border border-orion-navy-200 px-3 py-1 text-xs font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
          >
            {previewing ? "Ocultar" : "Ver"}
          </button>
          {canRecover && !current && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded-lg border border-orion-navy-200 px-3 py-1 text-xs font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
            >
              Recuperar esta versión
            </button>
          )}
        </div>
      </div>

      {previewing &&
        (parsedContent ? (
          <div className="mt-3">
            <ReadOnlyView content={parsedContent} catalogs={catalogs} />
          </div>
        ) : (
          <p className="mt-3 text-xs text-red-600">Esta versión no tiene contenido válido para mostrar.</p>
        ))}

      {confirming && (
        <div className="mt-3 space-y-2 rounded-lg bg-orion-navy-100/40 p-3 text-sm">
          <p className="text-orion-navy-700">
            ¿Recuperar la versión {versionNumber} ({formatShortDate(createdAt)})? Se creará una versión nueva
            con este contenido - las versiones existentes no se modifican ni se eliminan.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={restoring}
              onClick={() =>
                startRestoring(async () => {
                  const result = await retryOnStaleSession(restoreSessionVersion, resourceId, versionId);
                  if (isStaleSessionResult(result)) {
                    setError("No se pudo verificar tu sesión. Vuelve a intentarlo.");
                    return;
                  }
                  if (result.error) {
                    setError(result.error);
                    return;
                  }
                  setConfirming(false);
                  onRestored();
                })
              }
              className="rounded-lg bg-orion-navy-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
            >
              {restoring ? "Recuperando…" : "Confirmar"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-medium text-orion-navy-700"
            >
              Cancelar
            </button>
          </div>
          {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
      )}
    </div>
  );
}

/**
 * Panel de historial de versiones de una sesión - mismo criterio que
 * VersionHistoryPanel de fichas: numeración/vigencia desde
 * versionHistory.ts, "Versión actual" SIEMPRE por
 * resources.current_version_id.
 */
export default function VersionHistoryPanel({
  resourceId,
  versions,
  currentVersionId,
  catalogs,
  canRecover,
  onRestored,
}: {
  resourceId: string;
  versions: ResourceVersionRow[];
  currentVersionId: string | null;
  catalogs: SessionCatalogs;
  canRecover: boolean;
  onRestored: () => void;
}) {
  const numbered = assignVersionNumbers(versions);
  const numberById = new Map(numbered.map((n) => [n.version.id, n.versionNumber]));
  const displayList = [...numbered].reverse();

  const [selected, setSelected] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);

  function toggleCompare(versionId: string) {
    setSelected((prev) => {
      if (prev.includes(versionId)) return prev.filter((id) => id !== versionId);
      if (prev.length >= 2) return [prev[1], versionId];
      return [...prev, versionId];
    });
    setComparing(false);
  }

  const compareVersions =
    selected.length === 2
      ? [...selected]
          .sort((a, b) => (numberById.get(a) ?? 0) - (numberById.get(b) ?? 0))
          .map((id) => versions.find((v) => v.id === id))
      : null;

  return (
    <div className="space-y-3 rounded-xl border border-orion-navy-100 bg-white p-4">
      <p className="text-sm font-semibold text-orion-navy-900">Historial de versiones</p>

      <div className="space-y-2">
        {displayList.map(({ version, versionNumber }) => (
          <VersionRow
            key={version.id}
            resourceId={resourceId}
            versionId={version.id}
            versionNumber={versionNumber}
            createdAt={version.created_at}
            content={version.content}
            catalogs={catalogs}
            current={isCurrentVersion(version.id, currentVersionId)}
            canRecover={canRecover}
            selected={selected.includes(version.id)}
            onToggleCompare={() => toggleCompare(version.id)}
            onRestored={onRestored}
          />
        ))}
      </div>

      {selected.length === 2 && (
        <button
          type="button"
          onClick={() => setComparing((v) => !v)}
          className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
        >
          {comparing ? "Ocultar comparación" : "Comparar seleccionadas"}
        </button>
      )}

      {comparing &&
        compareVersions &&
        compareVersions[0] &&
        compareVersions[1] &&
        (() => {
          const [older, newer] = compareVersions;
          const olderContent = resolveSessionContent(older.content);
          const newerContent = resolveSessionContent(newer.content);
          if (!olderContent || !newerContent) {
            return <p className="text-xs text-red-600">No se puede comparar: contenido no disponible.</p>;
          }
          return (
            <VersionCompareView
              left={olderContent}
              right={newerContent}
              leftLabel={`Versión ${numberById.get(older.id)}`}
              rightLabel={`Versión ${numberById.get(newer.id)}`}
            />
          );
        })()}
    </div>
  );
}
