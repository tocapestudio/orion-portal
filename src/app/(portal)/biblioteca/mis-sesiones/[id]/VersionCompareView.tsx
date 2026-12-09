"use client";

import type { SessionContent } from "@/lib/validation/sessionContent";
import { diffSessionContent } from "../versionHistory";

function FieldBlock({ label, value, changed }: { label: string; value: string; changed: boolean }) {
  return (
    <div
      className={`rounded-lg border p-3 ${
        changed ? "border-orion-pistachio-600 bg-orion-pistachio-100" : "border-orion-navy-100"
      }`}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-orion-navy-800">{value || "—"}</p>
    </div>
  );
}

function blocksSummary(content: SessionContent): string {
  if (content.blocks.length === 0) return "Sin bloques";
  return content.blocks
    .map((b, i) => `${i + 1}. ${b.name} (${b.elements.length} elemento${b.elements.length === 1 ? "" : "s"})`)
    .join("\n");
}

/**
 * Comparación campo a campo de dos versiones de sesión - mismo criterio
 * que VersionCompareView de fichas (sin diff de texto línea a línea).
 * Los bloques se comparan como UN solo campo (ver diffSessionContent):
 * se muestra un resumen por bloque (nombre + nº de elementos), no el
 * detalle de cada elemento - suficiente para ver "algo cambió aquí",
 * igual de "sencillo" que el resto de este panel.
 */
export default function VersionCompareView({
  left,
  right,
  leftLabel,
  rightLabel,
}: {
  left: SessionContent;
  right: SessionContent;
  leftLabel: string;
  rightLabel: string;
}) {
  const diff = diffSessionContent(left, right);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <p className="text-sm font-semibold text-orion-navy-900">{leftLabel}</p>
        <FieldBlock label="Nombre" value={left.title} changed={diff.title} />
        <FieldBlock label="Descripción" value={left.description} changed={diff.description} />
        <FieldBlock label="Programa" value={left.program ?? ""} changed={diff.program} />
        <FieldBlock
          label="Duración estimada"
          value={left.estimatedDurationMinutes != null ? `${left.estimatedDurationMinutes} min` : ""}
          changed={diff.estimatedDurationMinutes}
        />
        <FieldBlock label="Observaciones" value={left.observations} changed={diff.observations} />
        <FieldBlock label="Bloques" value={blocksSummary(left)} changed={diff.blocks} />
      </div>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-orion-navy-900">{rightLabel}</p>
        <FieldBlock label="Nombre" value={right.title} changed={diff.title} />
        <FieldBlock label="Descripción" value={right.description} changed={diff.description} />
        <FieldBlock label="Programa" value={right.program ?? ""} changed={diff.program} />
        <FieldBlock
          label="Duración estimada"
          value={right.estimatedDurationMinutes != null ? `${right.estimatedDurationMinutes} min` : ""}
          changed={diff.estimatedDurationMinutes}
        />
        <FieldBlock label="Observaciones" value={right.observations} changed={diff.observations} />
        <FieldBlock label="Bloques" value={blocksSummary(right)} changed={diff.blocks} />
      </div>
    </div>
  );
}
