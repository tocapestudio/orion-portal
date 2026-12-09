import { STALE_SESSION_ERROR_CODE, type StaleSessionResult } from "../../../../lib/retryOnStaleSession.ts";

export type SessionAuthGateResult =
  | { ok: true; userId: string }
  | { ok: false; result: StaleSessionResult }
  | { ok: false; result: null };

/**
 * Comprobación de usuario autenticado compartida por TODAS las
 * acciones de actions.ts - antes cada función repetía su propia
 * variante de "if (!user) return {error: ...}", y 5 de las 10 ni
 * siquiera comprobaban explícitamente que hubiera sesión (dependían
 * solo de la policy de RLS del UPDATE/RPC). Vive en su propio archivo
 * SIN imports de "@/..." (mismo motivo que athleteOwnership.ts) para
 * poder probarse con node --test, ya que actions.ts no se puede
 * importar fuera del bundler de Next (createClient usa next/headers).
 *
 * `result: null` significa "no hay sesión real" - el caller decide el
 * mensaje de error exacto porque la forma de retorno varía entre
 * SessionFormState y {error}. `result: StaleSessionResult` es el
 * fallo transitorio reintentable (ver retryOnStaleSession.ts): el
 * caller debe devolverlo tal cual, nunca traducirlo a otro mensaje.
 */
export function checkSessionActionAuth(
  userId: string | null | undefined,
  authErrorCode: string | null | undefined
): SessionAuthGateResult {
  if (authErrorCode === STALE_SESSION_ERROR_CODE) {
    return { ok: false, result: { staleSession: true, code: STALE_SESSION_ERROR_CODE } };
  }
  if (!userId) return { ok: false, result: null };
  return { ok: true, userId };
}
