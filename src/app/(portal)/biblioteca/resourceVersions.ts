/**
 * Logica pura del historial de versiones COMUN a cualquier
 * resource_type (numeracion/version vigente/formato de fecha) - SIN
 * import de Next.js/Supabase, testeable con node --test. El diff de
 * CONTENIDO (campo a campo) es especifico de cada esquema
 * (FichaContent/SessionContent) y vive en el versionHistory.ts de cada
 * carpeta "mis-*", no aqui - antes todo esto vivia junto en
 * mis-fichas/versionHistory.ts; se traslada la parte sin dependencia de
 * forma de contenido al introducir "Mis sesiones", que la necesita
 * igual.
 */

export interface VersionWithNumber<T> {
  versionNumber: number;
  version: T;
}

/**
 * Asigna un número de versión secuencial (1, 2, 3...) a partir del
 * ORDEN recibido - nunca lo recalcula ni lo reordena. El llamador debe
 * pasar las versiones ya en orden cronológico ascendente (ver
 * getResourceVersions en resources.ts, que ya aplica un criterio de
 * desempate determinista para fechas idénticas). No existe ninguna
 * columna de número de versión en core.resource_versions - esto es
 * puramente de presentación, nunca se guarda ni se envía al servidor.
 */
export function assignVersionNumbers<T>(versionsAscending: T[]): VersionWithNumber<T>[] {
  return versionsAscending.map((version, index) => ({ versionNumber: index + 1, version }));
}

/**
 * Si una versión es la vigente de un recurso - SIEMPRE comparando
 * contra `resources.current_version_id`, nunca por posición en la
 * lista (p.ej. "la última cronológicamente"), tal como se pidió
 * explícitamente.
 */
export function isCurrentVersion(versionId: string, currentVersionId: string | null): boolean {
  return currentVersionId !== null && versionId === currentVersionId;
}

/** Fecha corta en es-ES (p.ej. "4 nov 2026") - único punto de formato,
 * reutilizado por listados e historiales de cualquier tipo de recurso. */
export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}
