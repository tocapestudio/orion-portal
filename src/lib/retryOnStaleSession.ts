import type { AuthError } from "@supabase/supabase-js";

export const STALE_SESSION_ERROR_CODE: NonNullable<AuthError["code"]> = "refresh_token_already_used";

/**
 * Contrato que una Server Action debe DEVOLVER (nunca lanzar) para que
 * retryOnStaleSession() pueda reconocer de forma fiable un fallo
 * recuperable por "refresh_token_already_used" - ver la limitación de
 * serialización de errores lanzados documentada más abajo, junto a
 * isStaleSessionResult().
 *
 * Las dos propiedades son obligatorias y deben coincidir EXACTAMENTE
 * (literal `true` + este código exacto) para que se trate como
 * reintentable. Exigir ambas a la vez, en vez de solo `code`, evita
 * confundir un resultado de negocio legítimo que por casualidad tenga
 * su propio campo "code" (p.ej. un código de error de dominio ajeno a
 * autenticación) con esta condición concreta - ninguna acción existente
 * en el proyecto devuelve hoy un objeto con `staleSession: true`.
 */
export interface StaleSessionResult {
  staleSession: true;
  code: typeof STALE_SESSION_ERROR_CODE;
}

export function isStaleSessionResult(value: unknown): value is StaleSessionResult {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { staleSession?: unknown }).staleSession === true &&
    (value as { code?: unknown }).code === STALE_SESSION_ERROR_CODE
  );
}

/**
 * Repite, como máximo una vez, una Server Action de lectura que falló
 * específicamente por "refresh_token_already_used" (ver auditoría de
 * recuperación desde el navegador - una petición concurrente ya
 * renovó el refresh token y esta perdió la carrera). El reintento es
 * siempre una invocación nueva e independiente de la acción, nunca
 * una repetición dentro de la misma petición: es el único caso en el
 * que repetir puede tener éxito, porque para entonces el navegador ya
 * puede haber recibido las cookies renovadas de la petición ganadora.
 *
 * No introduce estado global, cachés, temporizadores ni sincronización
 * entre peticiones: cada llamada a retryOnStaleSession es autónoma y
 * no comparte nada con otras llamadas ni con otros usuarios. Un
 * resultado resuelto normal (que no cumpla isStaleSessionResult) se
 * devuelve tal cual, sin reintentar. Un error lanzado (throw/rechazo)
 * se propaga siempre sin inspeccionarlo - ver la limitación abajo. Si
 * el segundo intento TAMBIÉN resuelve con el contrato reintentable, se
 * devuelve ese resultado final tal cual (nunca se lanza ni se
 * convierte en un éxito aparente): es responsabilidad de quien llama a
 * retryOnStaleSession tratar ese resultado exactamente igual que lo
 * haría si hubiera llamado a la acción directamente sin este helper.
 *
 * LIMITACIÓN CONOCIDA (motivo por el que este helper NUNCA inspecciona
 * errores lanzados, solo valores resueltos): una Server Action que
 * lanza (throw) un error, en vez de devolverlo como parte de su valor
 * de retorno, no propaga su propiedad `code` al cliente de forma
 * fiable. React Server Components solo serializa una forma fija para
 * errores lanzados que cruzan ese límite - en desarrollo
 * `{name, message, stack, env}` (más `cause`/`errors` si existen), y en
 * producción solo un `digest` opaco - `code` nunca forma parte de
 * ninguna de esas dos formas (confirmado leyendo
 * react-server-dom-turbopack-server.node.{development,production}.js,
 * funciones serializeErrorValue/emitErrorChunk). Por eso el contrato
 * reintentable exige que la propia Server Action CAPTURE el error de
 * Supabase y lo traduzca a un valor devuelto con la forma
 * StaleSessionResult - adaptar las Server Actions candidatas a ese
 * patrón es un bloque posterior, deliberadamente fuera de este archivo.
 */
export async function retryOnStaleSession<Args extends unknown[], T>(
  action: (...args: Args) => Promise<T>,
  ...args: Args
): Promise<T> {
  const result = await action(...args);
  if (!isStaleSessionResult(result)) return result;
  return await action(...args);
}
