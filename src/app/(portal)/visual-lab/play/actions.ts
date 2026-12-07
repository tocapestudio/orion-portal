"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  isReactionTimeMetrics,
  isSimpleReactionMetrics,
  isClickTargetMetrics,
  isVisualMemoryMetrics,
} from "@/components/orionPlay/types";
import {
  SIMPLE_REACTION_EXERCISE_ID,
  CLICK_TARGETS_ACTIVITY_NAME,
  VISUAL_MEMORY_ACTIVITY_NAME,
} from "./effectiveConfig";
import { isValidTargetLog, isValidRoundLog } from "./resultRowMapping";
import { runSubmitPlayAttempt, type PlayAttemptOutcome, type PlayAttemptResult } from "./playAttemptCore";

// Extraccion a playAttemptCore.ts (ver ese archivo): el cuerpo real de
// submitPlayAttempt (desde la comprobacion de autorizacion hasta el
// ultimo INSERT) vive ahora alli, SIN ningun import de Next.js, para
// poder probarlo con node --test con un cliente Supabase simulado - esta
// extraccion no cambia ningun mensaje de error, condicion, ni el orden
// real de las llamadas a Supabase; solo el archivo donde vive el codigo.
// PlayAttemptResult/PlayAttemptOutcome se re-exportan tal cual desde
// playAttemptCore.ts, misma forma publica de siempre para quien ya los
// importaba desde aqui.
export type { PlayAttemptResult, PlayAttemptOutcome };

/**
 * Sustituye a apiClient.submitExerciseAttempt(...) de ORION Play. Crea
 * una ejecucion real en core.sessions/session_activities/results.
 *
 * Identidad: el usuario autenticado es el PROFESIONAL que opera el
 * Portal (professional_id = auth.uid()), nunca el cliente decide ese
 * valor. El atleta al que pertenece el resultado es athleteId,
 * explicito y distinto del usuario autenticado — asi funciona ya el
 * resto de Server Actions del Portal (createGoal, createAssignment...).
 *
 * Autorizacion profesional->atleta: NO se añade ninguna comprobacion
 * nueva. Se reutiliza exactamente la misma RLS que ya protege
 * sessions/session_activities/results ("professional inserta sessions
 * de sus atletas" -> is_professional_of_athlete(athlete_id)): si el
 * profesional autenticado no esta vinculado a este atleta, el INSERT de
 * sessions falla aqui mismo con un error de permisos.
 *
 * nature='performance' en session_activities (NOT NULL) separa esto por
 * construccion de evaluations/evaluation_results (clinico) — nunca se
 * toca esa cadena.
 *
 * Idempotencia (`idempotencyKey`, opcional): una clave generada UNA VEZ
 * por ejecucion en el cliente (ReactionTimeExercise.tsx), reenviada tal
 * cual en cada reintento de la MISMA ejecucion (fallo de red, un segundo
 * intento tras un error ya mostrado). El indice unico (device_id,
 * idempotency_key) que ya existe en Core no protege esta via: aqui
 * device_id siempre es null (escritura de profesional, no de
 * dispositivo), y Postgres no considera iguales dos NULL en un indice
 * unico.
 *
 * IMPORTANTE - esto NO es una garantia de exclusion mutua: es una
 * comprobacion de aplicacion (SELECT, luego INSERT solo de lo que falte),
 * en dos pasos separados, sin transaccion ni bloqueo que los una. Si dos
 * solicitudes con la MISMA idempotencyKey llegaran de verdad en paralelo
 * (p.ej. dos pestañas sobre la misma ejecucion - no el reintento normal
 * de un solo usuario, que es secuencial), ambas podrian leer "no existe
 * todavia" antes de que la otra termine de insertar, y crear filas
 * duplicadas. Cerrar esa ventana de verdad exigiria una constraint unica
 * nueva o un bloqueo a nivel de base de datos - fuera de alcance de este
 * cambio (no se toca el esquema). La proteccion real contra el caso
 * comun (un usuario reintentando tras ver un error) es esta comprobacion
 * MAS la guarda de un solo envio en vuelo de ExerciseExitButton.tsx.
 *
 * Recuperacion de una escritura parcial (reintento que encuentra un
 * intento anterior incompleto): en vez de asumir que la existencia de
 * `sessions` significa "ya guardado completo" (eso permitia que, si
 * session_activities o results fallaban antes, un reintento reportara
 * exito sin haber guardado nunca la actividad/el resultado), se
 * comprueba el estado REAL de cada eslabon de la cadena
 * (sessions -> session_activities -> results) y se inserta UNICAMENTE lo
 * que falte. Nunca se borra ni se repite una fila que ya existe: si
 * `sessions` ya existe, se reutiliza su id; si `session_activities` ya
 * existe, se reutiliza el suyo; solo se considera "ya guardado" (exito
 * sin insertar nada) cuando los 3 eslabones existen de verdad.
 *
 * Antes de reutilizar una `sessions` existente se comprueba que su
 * `status` coincida con el que le correspondería al `outcome` de ESTA
 * llamada - si no coincide, se rechaza con un error explícito en vez de
 * continuar (ver el bloque de abajo). No debería dispararse nunca con el
 * unico llamador real de hoy (el outcome de una ejecucion no cambia
 * retroactivamente para la misma idempotencyKey), es una defensa contra
 * un futuro llamador que lo hiciera mal, no una situacion esperada.
 *
 * Solo GO (exerciseId==='simple-reaction', añadido en esta fase): mismo
 * flujo de principio a fin (identidad, autorizacion via RLS, idempotencia,
 * recuperacion de escritura parcial) sin ninguna diferencia - solo
 * cambian el validador de metricas, config_used y el mapeo a
 * core.results (ver las ramas por exerciseId mas abajo). DEUDA TECNICA
 * documentada junto a resolveReactionTimeActivityId: Solo GO no tiene
 * fila propia en core.activity_catalog (no se crea automaticamente) y
 * reutiliza provisionalmente la de 'reaction-time' - la distincion real
 * entre ambos ejercicios vive en session_activities.config_used y en la
 * FORMA/el campo `exerciseId` de results.metrics, nunca en
 * activity_catalog_id.
 */
export async function submitPlayAttempt(
  athleteId: string,
  exerciseId: string,
  metrics: Record<string, unknown>,
  options?: {
    outcome?: PlayAttemptOutcome
    idempotencyKey?: string
    /** Fase B (fiabilidad de datos) - configuracion REAL capturada por
     * cada ejercicio (effectiveConfigRef, Fase A), opaca para esta
     * funcion: no se valida su forma interna (no es un tipo con
     * validador propio como `metrics`, es descriptiva, no de
     * autorizacion), solo se comprueba que sea un objeto antes de
     * confiar en ella - ver buildConfigUsed mas abajo. Opcional: si esta
     * ausente, config_used sigue cayendo en las constantes fijas de
     * siempre (ver REACTION_TIME_CONFIG_USED/SIMPLE_REACTION_CONFIG_USED),
     * sin ningun cambio de comportamiento para un llamador que todavia no
     * la envie. */
    effectiveConfig?: Record<string, unknown>
  }
): Promise<PlayAttemptResult> {
  if (
    exerciseId !== "reaction-time" &&
    exerciseId !== SIMPLE_REACTION_EXERCISE_ID &&
    exerciseId !== CLICK_TARGETS_ACTIVITY_NAME &&
    exerciseId !== VISUAL_MEMORY_ACTIVITY_NAME
  ) {
    return { error: `Ejercicio "${exerciseId}" todavía no está conectado a ORION Core.` };
  }
  if (exerciseId === "reaction-time" && !isReactionTimeMetrics(metrics)) {
    return { error: "Las métricas recibidas no tienen el formato esperado de Reaction Time." };
  }
  if (exerciseId === SIMPLE_REACTION_EXERCISE_ID && !isSimpleReactionMetrics(metrics)) {
    return { error: "Las métricas recibidas no tienen el formato esperado de Tiempo de reacción." };
  }
  if (exerciseId === CLICK_TARGETS_ACTIVITY_NAME && !isClickTargetMetrics(metrics)) {
    return { error: "Las métricas recibidas no tienen el formato esperado de Click Targets." };
  }
  if (exerciseId === VISUAL_MEMORY_ACTIVITY_NAME && !isVisualMemoryMetrics(metrics)) {
    return { error: "Las métricas recibidas no tienen el formato esperado de Visual Memory Precision." };
  }
  // Fiabilidad de datos: targetLog/roundLog son propiedades de transporte
  // (ver resultRowMapping.ts) que isClickTargetMetrics/isVisualMemoryMetrics
  // NUNCA miran - sin esta comprobacion, un log malformado solo se detectaba
  // dentro de buildClickTargetsResultRow/buildVisualMemoryResultRow, YA
  // DESPUES de haber insertado sessions/session_activities (ver mas abajo).
  // Se valida aqui, ANTES de createClient()/cualquier escritura, para que un
  // log invalido nunca llegue a crear ninguna fila huerfana - exactamente
  // el mismo resultado (`isValidTargetLog`/`isValidRoundLog` de
  // resultRowMapping.ts, reutilizados tal cual, sin duplicar la regla) que
  // usan los builders mas abajo, solo que AQUI se rechaza antes de tiempo.
  if (
    exerciseId === CLICK_TARGETS_ACTIVITY_NAME &&
    metrics.targetLog !== undefined &&
    !isValidTargetLog(metrics.targetLog)
  ) {
    return { error: "El registro detallado de intentos (targetLog) no tiene el formato esperado." };
  }
  if (
    exerciseId === VISUAL_MEMORY_ACTIVITY_NAME &&
    metrics.roundLog !== undefined &&
    !isValidRoundLog(metrics.roundLog)
  ) {
    return { error: "El registro detallado de rondas (roundLog) no tiene el formato esperado." };
  }
  if (!athleteId) {
    return { error: "Falta el atleta para el que se ejecuta el ejercicio." };
  }

  const outcome: PlayAttemptOutcome = options?.outcome ?? "completed";
  const idempotencyKey = options?.idempotencyKey || null;
  const effectiveConfig = options?.effectiveConfig;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión no válida." };

  // Delegacion a playAttemptCore.ts (ver ese archivo): desde aqui en
  // adelante, el codigo es exactamente el mismo que antes vivia en esta
  // funcion (comprobacion de autorizacion, idempotencia, recuperacion de
  // escritura parcial, INSERTs) - solo se movio de archivo para poder
  // probarlo con node --test con un cliente Supabase simulado, inyectando
  // `supabase`/`user.id` ya resueltos en vez de que la funcion los
  // resuelva ella misma.
  const result = await runSubmitPlayAttempt(
    supabase,
    user.id,
    athleteId,
    exerciseId,
    metrics,
    outcome,
    idempotencyKey,
    effectiveConfig
  );

  if (!result.error) {
    revalidatePath(`/visual-lab/play/${exerciseId}/${athleteId}`);
  }
  return result;
}
