"use server";

/**
 * Verificacion server-side de la seleccion ACTIVA de deportista (Fase 1
 * del contexto compartido de Visual Lab) - archivo DELIBERADAMENTE
 * separado de actions.ts (que contiene submitPlayAttempt y toda la
 * persistencia de resultados): esta funcion no escribe nada, no toca
 * sessions/session_activities/results, y mezclarla con esa logica
 * dificultaria distinguir "codigo que persiste intentos" de "codigo que
 * solo resuelve quien esta seleccionado".
 *
 * Mismo patron exacto que getLastVisitedProfileIfAccessible
 * (src/app/(portal)/perfiles/actions.ts): re-consulta `athletes` por id
 * usando el cliente de Supabase del SERVIDOR (RLS real, no un atajo) -
 * si el profesional autenticado no tiene acceso a ese atleta,
 * `.maybeSingle()` devuelve null y esta funcion propaga null. El id
 * guardado en localStorage (ver ../../../../lib/selectedAthlete.ts)
 * NUNCA se trata como prueba de autorizacion por si mismo - esta es la
 * unica forma en que "hay una seleccion guardada" se convierte en "se
 * puede ofrecer de verdad", y es exactamente la misma barrera que ya usa
 * getAthleteById() en [athleteId]/page.tsx, sin duplicarla de forma
 * distinta ni debilitarla.
 *
 * NOTA (corrección arquitectónica posterior a la Fase 2): este archivo
 * sigue viviendo bajo visual-lab/play/ por minimizar cambios de ruta de
 * importación mientras el indicador antiguo (orionPlayV2/ui/
 * SelectedAthleteIndicator.tsx) sigue presente sin usarse - ver ese
 * archivo y visual-lab/play/layout.tsx para el estado de la migración.
 * Ya NO es exclusivo de ORION Play: getMyAthletesForSelection (mas abajo)
 * lo usa el nuevo indicador compartido de /visual-lab/layout.tsx. Mover
 * este archivo a visual-lab/ queda pendiente para cuando se retire el
 * indicador antiguo, no en este cambio (migracion en pasos pequeños).
 */

import { createClient } from "@/lib/supabase/server";
import { isValidAthleteId } from "@/lib/selectedAthlete";
import { getMyAthletes, getMyAthletesRetryable, getMyActiveAthleteIds } from "@/lib/data/athletes";
import { getAuthenticatedUserResult } from "@/lib/auth/getAuthenticatedUser";
import { STALE_SESSION_ERROR_CODE, isStaleSessionResult, type StaleSessionResult } from "@/lib/retryOnStaleSession";

export interface SelectedAthleteResult {
  athleteId: string;
  fullName: string;
  shortId: number;
}

/** Consulta compartida (relacion activa + fila de athletes) usada por
 * getSelectedAthleteIfAccessible() y getSelectedAthleteIfAccessibleRetryable()
 * una vez que cada una ya resolvio su propio usuario - ver ambas mas abajo. */
async function fetchSelectedAthleteIfAccessible(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  athleteId: string
): Promise<SelectedAthleteResult | null> {
  const athleteIds = await getMyActiveAthleteIds(supabase, userId);
  if (!athleteIds.includes(athleteId)) return null;

  const { data, error } = await supabase
    .from("athletes")
    .select("id, full_name, short_id")
    .eq("id", athleteId)
    .maybeSingle();
  if (error) throw error;

  if (!data) return null;

  return {
    athleteId: data.id,
    fullName: data.full_name,
    shortId: data.short_id,
  };
}

/**
 * Devuelve los datos minimos visibles del deportista (nombre, ORION ID)
 * SOLO si el profesional autenticado tiene relacion ACTIVA real con el
 * atleta (ver getMyActiveAthleteIds en @/lib/data/athletes) - no basta
 * con que RLS deje pasar la consulta porque el usuario tiene rol admin.
 * null en cualquier otro caso (id con formato invalido, sin sesion,
 * atleta inexistente, o atleta existente pero no autorizado para este
 * profesional - todos se tratan igual desde fuera, sin distinguir cual
 * fue, igual que ya hace getAthleteById()). Un fallo real de CUALQUIERA
 * de las dos consultas (relacion activa o el atleta en si) SIGUE
 * propagandose (no se atrapa aqui) - solo las condiciones de "no
 * accesible" se convierten en null, nunca un error de base de datos
 * real.
 *
 * Firma y comportamiento SIN CAMBIOS - sigue siendo lo que usa
 * react-access/route.ts, que depende de que esto nunca devuelva nada
 * distinto de SelectedAthleteResult | null. Los consumidores del panel
 * de Visual Lab (AthleteSelectionGate, SelectedAthleteIndicator,
 * useVerifiedSelectedAthlete) usan en su lugar
 * getSelectedAthleteIfAccessibleRetryable() (mas abajo), que sí puede
 * distinguir un fallo transitorio de autenticacion.
 */
export async function getSelectedAthleteIfAccessible(
  athleteId: string
): Promise<SelectedAthleteResult | null> {
  if (!isValidAthleteId(athleteId)) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  return fetchSelectedAthleteIfAccessible(supabase, user.id, athleteId);
}

/**
 * Igual que getSelectedAthleteIfAccessible(), pero usa
 * getAuthenticatedUserResult() (ver @/lib/auth/getAuthenticatedUser) para
 * distinguir "sin sesion" de un fallo transitorio de renovacion de
 * sesion (refresh_token_already_used - ver auditoria de recuperacion
 * desde el navegador): en ese caso concreto devuelve el contrato
 * StaleSessionResult en vez de null, para que
 * retryOnStaleSession() (en el cliente) pueda repetir la comprobacion
 * una sola vez con una peticion nueva. Para cualquier otro caso (sin
 * sesion de verdad, atleta no accesible, atleta inexistente) el
 * comportamiento es IDENTICO a getSelectedAthleteIfAccessible(): se
 * devuelve null, nunca se asume una seleccion valida sin verificarla.
 */
export async function getSelectedAthleteIfAccessibleRetryable(
  athleteId: string
): Promise<SelectedAthleteResult | StaleSessionResult | null> {
  if (!isValidAthleteId(athleteId)) return null;

  const supabase = await createClient();
  const { user, error } = await getAuthenticatedUserResult();
  if (error?.code === STALE_SESSION_ERROR_CODE) {
    return { staleSession: true, code: STALE_SESSION_ERROR_CODE };
  }
  if (!user) return null;

  return fetchSelectedAthleteIfAccessible(supabase, user.id, athleteId);
}

export interface AthleteSelectionOption {
  id: string;
  label: string;
  shortId: number;
}

/**
 * Lista de deportistas para el panel de seleccion del indicador
 * compartido de Visual Lab - deliberadamente NO se llama desde el layout
 * (que se montaria en cada pagina de /visual-lab/*), sino solo cuando el
 * profesional abre el panel ("Elegir"/"Cambiar"), para no repetir esta
 * consulta en cada navegacion. Reutiliza getMyAthletes() tal cual (ya
 * filtrado por RLS, sin modificarlo) y solo remapea la forma al
 * `AthleteOption` que ya espera AthletePicker.tsx (id/label/shortId).
 */
export async function getMyAthletesForSelection(): Promise<AthleteSelectionOption[]> {
  const athletes = await getMyAthletes();
  return athletes.map((a) => ({ id: a.id, label: a.full_name, shortId: a.short_id }));
}

/**
 * Igual que getMyAthletesForSelection(), pero usa getMyAthletesRetryable()
 * (ver @/lib/data/athletes) para distinguir un fallo transitorio de
 * renovacion de sesion (refresh_token_already_used) de una lista
 * realmente vacia: en ese caso devuelve el contrato StaleSessionResult en
 * vez de lanzar, para que retryOnStaleSession() (en el cliente) pueda
 * repetir la consulta una sola vez. getMyAthletesForSelection() sigue sin
 * cambios para su consumidor existente (SelectedAthleteIndicator.tsx,
 * indicador antiguo de orionPlayV2/ui/).
 */
export async function getMyAthletesForSelectionRetryable(): Promise<
  AthleteSelectionOption[] | StaleSessionResult
> {
  const athletes = await getMyAthletesRetryable();
  if (isStaleSessionResult(athletes)) return athletes;
  return athletes.map((a) => ({ id: a.id, label: a.full_name, shortId: a.short_id }));
}
