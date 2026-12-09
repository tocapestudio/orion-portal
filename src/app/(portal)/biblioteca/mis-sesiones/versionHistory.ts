/**
 * Logica pura del DIFF de contenido de una sesión - SIN import de
 * Next.js/Supabase (solo de sessionContent.ts, por ruta RELATIVA con
 * extension .ts explicita, mismo motivo documentado en
 * fichaForm.ts/athleteOwnership.ts). La numeración/vigencia/formato de
 * fecha, COMUNES a cualquier resource_type, viven en
 * biblioteca/resourceVersions.ts y se reexportan aquí - mismo patrón ya
 * aplicado en mis-fichas/versionHistory.ts.
 */

import type { SessionContent } from "../../../../lib/validation/sessionContent.ts";

export { assignVersionNumbers, isCurrentVersion, formatShortDate } from "../resourceVersions.ts";
export type { VersionWithNumber } from "../resourceVersions.ts";

export interface SessionContentDiff {
  title: boolean;
  description: boolean;
  program: boolean;
  estimatedDurationMinutes: boolean;
  observations: boolean;
  /** true si el árbol de bloques/elementos difiere en cualquier forma
   * (añadido/eliminado/reordenado/reconfigurado) - sin diff campo a
   * campo dentro del árbol, igual de "sencillo, no línea a línea" que
   * diffFichaContent.steps. */
  blocks: boolean;
}

/** Compara dos contenidos de sesión campo a campo - true = el campo
 * difiere. Mismo criterio que diffFichaContent (sin librería de diff de
 * texto). */
export function diffSessionContent(a: SessionContent, b: SessionContent): SessionContentDiff {
  return {
    title: a.title !== b.title,
    description: a.description !== b.description,
    program: a.program !== b.program,
    estimatedDurationMinutes: a.estimatedDurationMinutes !== b.estimatedDurationMinutes,
    observations: a.observations !== b.observations,
    blocks: JSON.stringify(a.blocks) !== JSON.stringify(b.blocks),
  };
}
