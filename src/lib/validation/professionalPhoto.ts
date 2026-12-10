/**
 * Validacion de la fotografia de perfil del PROFESIONAL (distinta de la
 * de los deportistas, ver athletePhoto.ts) - reutiliza integramente la
 * logica de ese archivo (limite de tamaño, sniffing de magic numbers,
 * saneado de nombre, criterio ruta-vs-URL absoluta): ninguna de esas
 * reglas es especifica de deportistas, son validaciones genericas de
 * imagen que no tiene sentido duplicar aqui.
 */
import {
  ATHLETE_PHOTO_MAX_BYTES,
  isAllowedAthletePhotoMimeType,
  isStoredAthletePhotoPath,
  sanitizeAthletePhotoFileName,
  sniffImageMimeType,
  type AthletePhotoMimeType,
} from "./athletePhoto.ts";

export const PROFESSIONAL_PHOTO_MAX_BYTES = ATHLETE_PHOTO_MAX_BYTES;
export const isAllowedProfessionalPhotoMimeType = isAllowedAthletePhotoMimeType;
/** Mismo criterio que isStoredAthletePhotoPath - es generico (solo mira
 * si el valor empieza por un esquema http/https), no especifico de
 * deportistas, asi que se reutiliza tal cual en vez de duplicarlo. */
export const isStoredProfessionalPhotoPath = isStoredAthletePhotoPath;
export { sniffImageMimeType };
export type ProfessionalPhotoMimeType = AthletePhotoMimeType;

/**
 * Bucket privado e INDEPENDIENTE del de deportistas (athlete-photos) -
 * requisito explicito de aislamiento entre la foto del profesional y
 * las de sus deportistas. Debe crearse en Supabase Storage (fuera de
 * este cambio - ver informe de Fase 1, pendiente de autorizacion/
 * creacion) antes de poder usarse de verdad: este archivo NO presupone
 * que exista, y updateProfilePhoto (ver configuracion/photoActions.ts)
 * distingue explicitamente ese caso en vez de fallar con un error
 * generico.
 */
export const PROFESSIONAL_PHOTO_BUCKET = "professional-photos";

/**
 * Ruta de Storage para la foto de perfil de UN profesional - SIEMPRE
 * prefijada por su PROPIO id (profesional autenticado, nunca un id
 * ajeno) - lo que debe comprobar la policy de storage.objects de este
 * bucket (carpeta = auth.uid() propio, sin relacion con ningun
 * deportista - a diferencia de la policy de athlete-photos, que si
 * depende de core.is_professional_of_athlete). `timestamp` se recibe
 * como parametro (en vez de leer Date.now() aqui) para que esta
 * funcion sea pura y testeable - mismo criterio que
 * buildAthletePhotoPath.
 */
export function buildProfessionalPhotoPath(professionalId: string, fileName: string, timestamp: number): string {
  return `${professionalId}/${timestamp}-${sanitizeAthletePhotoFileName(fileName)}`;
}
