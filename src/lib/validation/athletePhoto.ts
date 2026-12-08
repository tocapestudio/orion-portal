/**
 * Logica pura de validacion de la fotografia de un deportista - SIN
 * import de Next.js/Supabase, testeable con node --test, mismo motivo
 * documentado en physicalMaterial.ts/fichaForm.ts.
 */
export const ATHLETE_PHOTO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export type AthletePhotoMimeType = "image/jpeg" | "image/png" | "image/webp";
const ALLOWED_MIME_TYPES: readonly AthletePhotoMimeType[] = ["image/jpeg", "image/png", "image/webp"];

export function isAllowedAthletePhotoMimeType(mimeType: string): mimeType is AthletePhotoMimeType {
  return (ALLOWED_MIME_TYPES as readonly string[]).includes(mimeType);
}

/** Nombre de archivo saneado para la ruta de Storage - mismo criterio
 * que buildMaterialImagePath/uploadBoardMedia: solo [a-zA-Z0-9._-], con
 * un valor de respaldo si queda vacío tras sanear. */
export function sanitizeAthletePhotoFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_") || "foto";
}

/**
 * Ruta de Storage para la foto de un atleta - SIEMPRE prefijada por
 * athleteId (lo que comprueba la policy de storage.objects propuesta,
 * via core.is_professional_of_athlete - ver propuesta de
 * infraestructura, pendiente de autorizacion/creacion). `timestamp` se
 * recibe como parametro (en vez de leer Date.now() aqui) para que esta
 * funcion sea pura y testeable.
 */
export function buildAthletePhotoPath(athleteId: string, fileName: string, timestamp: number): string {
  return `${athleteId}/${timestamp}-${sanitizeAthletePhotoFileName(fileName)}`;
}

/**
 * core.athletes.profile_image admite dos formatos a la vez (requisito
 * de compatibilidad con valores ya existentes): una ruta de Storage del
 * bucket privado athlete-photos (p.ej. "uuid/169...-foto.jpg", necesita
 * URL firmada para poder mostrarse) o una URL absoluta antigua guardada
 * directamente (http/https, ya servible tal cual, sin firmar). Se
 * distinguen por el unico criterio fiable disponible: una ruta de
 * Storage nunca empieza por un esquema de URL.
 */
export function isStoredAthletePhotoPath(value: string): boolean {
  return !/^https?:\/\//i.test(value);
}

/**
 * Sniffing de los primeros bytes reales del archivo (magic numbers) -
 * nunca se confia en `file.type` ni en la extension del nombre (los
 * declara el navegador, trivialmente falseables). Devuelve null si no
 * coincide con ninguno de los 3 formatos admitidos - el llamador debe
 * rechazar el archivo en ese caso, no asumir un formato por defecto.
 */
export function sniffImageMimeType(bytes: Uint8Array): AthletePhotoMimeType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 && // "RIFF"
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50 // "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}
