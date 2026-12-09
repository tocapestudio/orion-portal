/**
 * Insignias de recurso compartidas entre TODOS los tipos de
 * core.resources (fichas, sesiones...) - status/trashed_at son
 * columnas genéricas de core.resources, no específicas de ningún
 * resource_type. Antes vivía solo en mis-fichas/ (duplicada, con una
 * inconsistencia real que ya se corrigió ahí) - se traslada un nivel
 * arriba al introducir "Mis sesiones", que necesita exactamente la
 * misma insignia sin ningún cambio.
 */

const STATUS_LABELS: Record<string, string> = {
  draft: "Borrador",
  ready: "Listo",
  archived: "Archivado",
};

/** Mismo vocabulario de 3 tonos discretos ya usado por StatusPill en
 * visual-lab/moduleMeta.tsx (accent/neutral/muted). Identidad visual
 * 2.0: el tono "accent"/"ready" pasa de orion-accent a la escala
 * pistacho, texto navy para contraste AA sobre el fondo claro. */
const STATUS_BADGE_CLASSES: Record<string, string> = {
  draft: "bg-orion-navy-100 text-orion-navy-600",
  ready: "bg-orion-pistachio-200 text-orion-navy-700",
  archived: "bg-orion-navy-50 text-orion-navy-300",
};

export function ResourceStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
        STATUS_BADGE_CLASSES[status] ?? "bg-orion-navy-100 text-orion-navy-600"
      }`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

/** Insignia aparte para "en la papelera" - trashed_at es ORTOGONAL a
 * status (ver migración de papelera), así que nunca sustituye a
 * ResourceStatusBadge, siempre se muestra junto a ella. */
export function TrashBadge() {
  return (
    <span className="shrink-0 rounded-full bg-orion-navy-50 px-2 py-0.5 text-xs text-orion-navy-300">
      En la papelera
    </span>
  );
}
