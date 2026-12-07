/**
 * Extraccion PURA (dependencia inyectada) del cuerpo de submitPlayAttempt
 * (actions.ts) - SIN ningun import en tiempo de ejecucion de Next.js
 * (`createClient`, `next/headers`, `next/cache`), comprobable con el test
 * runner nativo de Node (node --test). Mismo patron ya establecido en
 * athleteOwnership.ts/reactAccess.ts/selectedAthleteVerificationState.ts
 * de este proyecto: actions.ts importa `createClient` de
 * "@/lib/supabase/server" a nivel de modulo (acoplado a cookies/next),
 * lo que impide a Node resolver ese archivo fuera del bundler de Next.js
 * - esta funcion recibe el cliente Supabase YA RESUELTO por parametro, en
 * vez de crearlo ella misma.
 *
 * EXTRACCION MINIMA, no una reescritura: el cuerpo de runSubmitPlayAttempt
 * es exactamente el mismo codigo que vivia en submitPlayAttempt desde la
 * comprobacion de autorizacion hasta el ultimo INSERT de resultados (sin
 * la validacion de exerciseId/metrics, que se queda en actions.ts porque
 * ocurre ANTES de createClient()/auth.getUser() en el codigo original -
 * moverla aqui habria cambiado el orden real de operaciones para una
 * peticion sin sesion y con un exerciseId invalido). Ningun mensaje de
 * error, ninguna condicion, ningun orden de llamadas a Supabase se ha
 * modificado - solo el lugar donde vive el codigo y el origen del
 * cliente Supabase (parametro en vez de `await createClient()`).
 */

import { randomUUID } from "crypto";
// Ruta RELATIVA (no el alias @/) a proposito: getMyActiveAthleteIds es un
// import de VALOR (no `import type`), asi que su especificador SI
// sobrevive a la compilacion y Node necesita poder resolverlo con
// node --test - el alias @/ solo lo resuelve el bundler de Next.js. Mismo
// motivo exacto por el que athletes.ts re-exporta este modulo con
// "./athleteOwnership" en vez de "@/lib/data/athleteOwnership".
//
// Extension `.ts` explicita (no habitual en el resto del proyecto):
// comprobado empiricamente que Node, al resolver TypeScript nativamente,
// exige la extension exacta para una ruta relativa - sin ella falla con
// ERR_MODULE_NOT_FOUND. tsconfig.json activa `allowImportingTsExtensions`
// (compatible porque `noEmit: true` y `moduleResolution: "bundler"` ya
// estaban activos) especificamente para permitir esta unica linea; no
// cambia la resolucion de ninguna otra importacion del proyecto.
import { getMyActiveAthleteIds, type CoreSupabaseClient } from "../../../../lib/data/athleteOwnership.ts";
import type { ReactionTimeMetrics, SimpleReactionMetrics } from "@/components/orionPlay/types";
import type { ClickTargetMetrics, VisualMemoryMetrics } from "@/components/orionPlayV2/lib/types";
// Misma extension `.ts` explicita y mismo motivo exacto que
// athleteOwnership.ts arriba (import de VALOR por ruta relativa - Node
// exige la extension exacta; allowImportingTsExtensions de
// tsconfig.json lo permite).
import {
  REACTION_TIME_ACTIVITY_NAME,
  SIMPLE_REACTION_EXERCISE_ID,
  CLICK_TARGETS_ACTIVITY_NAME,
  VISUAL_MEMORY_ACTIVITY_NAME,
  buildConfigUsed,
} from "./effectiveConfig.ts";
import {
  buildReactionTimeResultRow,
  buildSimpleReactionResultRow,
  buildClickTargetsResultRow,
  buildVisualMemoryResultRow,
  type ClickTargetRecordForPersistence,
  type VisualMemoryRoundRecordForPersistence,
} from "./resultRowMapping.ts";

export interface PlayAttemptResult {
  error: string | null;
}

/** 'completed': finalizacion normal. 'interrupted': el usuario detuvo el
 * ejercicio antes de tiempo (ver StoppedScreen en ReactionTimeExercise.tsx) -
 * se refleja en sessions.status='cancelled' (unico valor existente del
 * CHECK de Core que tiene sentido para una ejecucion abandonada;
 * 'in_progress'/'completed' no aplican) y session_activities.status=
 * 'interrupted' (esa columna no tiene CHECK en Core, acepta texto libre -
 * confirmado contra la base real, no solo las migraciones). Ninguno de
 * los dos requiere una migracion. */
export type PlayAttemptOutcome = "completed" | "interrupted";

const PLAY_MODALITY_ID = "play";

/**
 * Resuelve (NUNCA crea) la fila de activity_catalog de Reaction Time.
 * RLS de core.activity_catalog solo permite INSERT a un profesional
 * cuando modality_id='manual' ("professional crea actividades
 * manuales") — cualquier otro modality_id (incluido 'play') solo lo
 * puede insertar un admin. Por eso esta funcion nunca intenta un
 * insert: si la fila no existe, es un problema de catalogo a resolver
 * por un administrador, no algo que esta Server Action deba (ni pueda)
 * arreglar sola.
 *
 * DEUDA TECNICA (Solo GO): esta funcion tambien se reutiliza para
 * exerciseId==='simple-reaction' (ver runSubmitPlayAttempt mas abajo) -
 * Solo GO NO tiene su propia fila en core.activity_catalog (no se crea
 * automaticamente, restriccion explicita de esta fase) y provisionalmente
 * comparte el activity_catalog_id de 'reaction-time'. Esto significa que
 * session_activities.activity_catalog_id es IDENTICO para ejecuciones de
 * Go/No Go y de Solo GO - NO sirve por si solo para distinguirlas. La
 * distincion real vive en otro sitio, sin tocar esquema: el campo
 * `exerciseId` que se añade a session_activities.config_used y a
 * results.metrics (ver SIMPLE_REACTION_CONFIG_USED y
 * buildSimpleReactionResultRow mas abajo), y la propia FORMA de
 * results.metrics (SimpleReactionMetrics no tiene correctResponses/
 * falseAlarms/misses; ReactionTimeMetrics no tiene validTrials/omissions/
 * falseStarts - las formas no se solapan). Si en el futuro se crea una
 * fila de catalogo propia para 'simple-reaction' (accion manual de un
 * administrador, fuera de esta Server Action), esta funcion deberia
 * dejar de reutilizarse para Solo GO y resolverse por su propio `name`.
 */
async function resolveReactionTimeActivityId(
  supabase: CoreSupabaseClient
): Promise<{ id: string | null; error: string | null }> {
  const { data, error } = await supabase
    .from("activity_catalog")
    .select("id")
    .eq("modality_id", PLAY_MODALITY_ID)
    .eq("name", REACTION_TIME_ACTIVITY_NAME)
    .maybeSingle();

  if (error) return { id: null, error: error.message };
  if (!data) {
    return {
      id: null,
      error:
        "No existe la actividad 'reaction-time' en el catálogo de ORION Play. Debe crearla un administrador antes de poder guardar resultados.",
    };
  }
  return { id: data.id, error: null };
}

/**
 * Version generica de resolveReactionTimeActivityId, para actividades que
 * SI tienen su propia fila de catalogo (Click Targets, Visual Memory
 * Precision) - a diferencia de Solo GO, no reutilizan el
 * activity_catalog_id de ninguna otra actividad. Mismo patron exacto
 * (RLS de activity_catalog solo permite INSERT a un profesional cuando
 * modality_id='manual'; para 'play' solo un admin - por eso esta funcion
 * tampoco intenta nunca un insert).
 *
 * Deliberadamente NO se reescribe resolveReactionTimeActivityId para
 * llamar a esta funcion (evitar tocar el camino ya validado de Go/No Go/
 * Solo GO) - hay una pequeña duplicacion a proposito, no es un olvido.
 */
async function resolveActivityIdByName(
  supabase: CoreSupabaseClient,
  activityName: string
): Promise<{ id: string | null; error: string | null }> {
  const { data, error } = await supabase
    .from("activity_catalog")
    .select("id")
    .eq("modality_id", PLAY_MODALITY_ID)
    .eq("name", activityName)
    .maybeSingle();

  if (error) return { id: null, error: error.message };
  if (!data) {
    return {
      id: null,
      error: `No existe la actividad '${activityName}' en el catálogo de ORION Play. Debe crearla un administrador antes de poder guardar resultados.`,
    };
  }
  return { id: data.id, error: null };
}

/**
 * Cuerpo real de submitPlayAttempt (actions.ts), desde la comprobacion de
 * autorizacion hasta el ultimo INSERT de resultados - extraido tal cual,
 * recibiendo `supabase`/`userId` por parametro (ya resueltos por el
 * llamador real via createClient()+auth.getUser(), o por un cliente
 * simulado en los tests) en vez de resolverlos aqui. `outcome`/
 * `idempotencyKey`/`effectiveConfig` llegan ya derivados de `options`
 * (misma derivacion que antes, ahora en actions.ts) para no duplicar esa
 * logica en dos sitios.
 *
 * Ver el comentario completo de submitPlayAttempt en actions.ts para la
 * explicacion detallada de identidad, autorizacion, idempotencia y
 * recuperacion de escritura parcial - no se repite aqui para no
 * divergir de esa unica fuente.
 */
export async function runSubmitPlayAttempt(
  supabase: CoreSupabaseClient,
  userId: string,
  athleteId: string,
  exerciseId: string,
  metrics: Record<string, unknown>,
  outcome: PlayAttemptOutcome,
  idempotencyKey: string | null,
  effectiveConfig: Record<string, unknown> | undefined
): Promise<PlayAttemptResult> {
  // Autorizacion de ESCRITURA explicita a nivel de aplicacion - mismo
  // principio ya aplicado en las funciones de lectura de athletes.ts
  // (getAthleteById/getAthletePlayResults/getSelectedAthleteIfAccessible):
  // las policies "admin todo sessions/session_activities/results" son
  // globales (USING/WITH CHECK (core.auth_has_role('admin'))), asi que
  // RLS por si sola NO basta para impedir que una cuenta con rol admin
  // sin relacion profesional activa escriba sesiones/resultados para un
  // atleta ajeno - ver auditoria previa. getMyActiveAthleteIds() nunca
  // consulta ni depende de ningun rol, asi que el resultado es el mismo
  // para admin que para cualquier otro profesional sin esa relacion.
  // Se comprueba ANTES de cualquier lectura de idempotencia/recuperacion
  // de escritura parcial y de cualquier INSERT, para que ninguno de esos
  // caminos pueda ejecutarse con un athleteId no autorizado.
  let activeAthleteIds: string[];
  try {
    activeAthleteIds = await getMyActiveAthleteIds(supabase, userId);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "No se pudo verificar el acceso al deportista." };
  }
  if (!activeAthleteIds.includes(athleteId)) {
    return { error: "No tienes una relación profesional activa con este deportista." };
  }

  const now = new Date().toISOString();
  const sessionStatus = outcome === "interrupted" ? "cancelled" : "completed";
  const sessionActivityStatus = outcome === "interrupted" ? "interrupted" : "completed";

  // sessionId/sessionActivityId quedan en null mientras no se sepa que ya
  // existen (primer intento) o se rellenan con los de un intento anterior
  // incompleto (reintento) - en ningun caso se vuelve a crear una fila
  // cuyo id ya se conoce aqui.
  let sessionId: string | null = null;
  let sessionActivityId: string | null = null;

  if (idempotencyKey) {
    const { data: existingSession, error: existingSessionError } = await supabase
      .from("sessions")
      .select("id, status")
      .eq("athlete_id", athleteId)
      .eq("professional_id", userId)
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();
    if (existingSessionError) return { error: existingSessionError.message };

    if (existingSession) {
      // Defensa adicional: el unico llamador real de hoy
      // (ReactionTimeExercise.tsx) siempre reenvia el mismo `outcome`
      // para la misma idempotencyKey en cualquier reintento (el outcome
      // se decide una vez, al pulsar "Detener" o al llegar a
      // resultados, y no puede cambiar retroactivamente para esa misma
      // ejecucion - ver handleExit/handleStopEarly). Si alguna vez
      // llegara un outcome distinto del que ya quedo grabado para esta
      // clave, no se asume cual de los dos es el correcto: se rechaza
      // explicitamente en vez de crear session_activities con un status
      // inconsistente con el de su sessions ya existente. No se inserta
      // ni se modifica nada en este caso.
      if (existingSession.status !== sessionStatus) {
        return {
          error:
            "El estado de la sesión existente no coincide con el de este intento (posible conflicto de reintento). No se ha guardado nada nuevo.",
        };
      }

      sessionId = existingSession.id;

      const { data: existingActivity, error: existingActivityError } = await supabase
        .from("session_activities")
        .select("id")
        .eq("session_id", sessionId)
        .eq("idempotency_key", idempotencyKey)
        .maybeSingle();
      if (existingActivityError) return { error: existingActivityError.message };

      if (existingActivity) {
        sessionActivityId = existingActivity.id;

        const { data: existingResults, error: existingResultsError } = await supabase
          .from("results")
          .select("id")
          .eq("session_activity_id", sessionActivityId)
          .limit(1);
        if (existingResultsError) return { error: existingResultsError.message };

        if (existingResults && existingResults.length > 0) {
          // Los 3 eslabones existen: ya se guardo correctamente en un
          // envio anterior de esta misma ejecucion. Exito idempotente,
          // no se inserta nada de nuevo.
          return { error: null };
        }
        // sessions + session_activities existen, results no: un intento
        // anterior se quedo a medias justo antes del ultimo paso. Se
        // completa mas abajo SOLO el resultado, sin tocar los dos que ya
        // existen.
      }
      // sessions existe, session_activities no: el intento anterior se
      // quedo a medias en el primer paso. Se completa mas abajo desde el
      // segundo eslabon, sin volver a crear sessions.
    }
  }

  if (!sessionId) {
    const { data: session, error: sessionError } = await supabase
      .from("sessions")
      .insert({
        athlete_id: athleteId,
        professional_id: userId,
        initiated_by: "professional",
        started_at: now,
        ended_at: now,
        status: sessionStatus,
        idempotency_key: idempotencyKey,
      })
      .select("id")
      .single();

    if (sessionError || !session) {
      return { error: `No se pudo crear la sesión: ${sessionError?.message ?? ""}` };
    }
    sessionId = session.id;
  }

  if (!sessionActivityId) {
    // Click Targets/Visual Memory resuelven su propia fila de catalogo,
    // por nombre, con resolveActivityIdByName - NUNCA la de reaction-time
    // (a diferencia de Solo GO, que si la reutiliza - ver DEUDA TECNICA
    // arriba). Go/No Go y Solo GO siguen exactamente igual que antes.
    const { id: activityId, error: activityError } =
      exerciseId === CLICK_TARGETS_ACTIVITY_NAME
        ? await resolveActivityIdByName(supabase, CLICK_TARGETS_ACTIVITY_NAME)
        : exerciseId === VISUAL_MEMORY_ACTIVITY_NAME
        ? await resolveActivityIdByName(supabase, VISUAL_MEMORY_ACTIVITY_NAME)
        : await resolveReactionTimeActivityId(supabase);
    if (activityError || !activityId) {
      return { error: activityError ?? "No se pudo resolver la actividad de catálogo." };
    }

    // Bug real de RLS encontrado y reproducido (BEGIN/ROLLBACK, sin
    // escribir en produccion): la policy SELECT "professional lee
    // session_activities de sus atletas" usa
    // core.athlete_id_of_session_activity(id), que vuelve a consultar
    // session_activities POR SU PROPIO id para resolver session_id ->
    // athlete_id. Esa auto-consulta no resuelve la fila que se esta
    // insertando EN ESE MISMO INSERT, asi que is_professional_of_athlete
    // recibe NULL y la comprobacion de visibilidad que Postgres aplica
    // automaticamente a un INSERT ... RETURNING falla - no el INSERT en
    // si (su WITH CHECK se cumple, verificado por separado), sino la
    // devolucion de la fila. Por eso `.select("id").single()` (que pide
    // RETURNING) fallaba con "violates row-level security policy" pese a
    // que el INSERT era valido; sin RETURNING, el mismo INSERT funciona
    // (tambien verificado). La correccion real de fondo esta en esa
    // policy/funcion SQL (fuera de alcance aqui, no se toca RLS): el
    // rodeo valido desde la aplicacion es generar el id en el cliente y
    // no pedir RETURNING en absoluto.
    sessionActivityId = randomUUID();

    const { error: sessionActivityError } = await supabase
      .from("session_activities")
      .insert({
        id: sessionActivityId,
        session_id: sessionId,
        activity_catalog_id: activityId,
        nature: "performance",
        order_index: 0,
        status: sessionActivityStatus,
        // Fase B: config_used real (buildConfigUsed), con fallback a las
        // constantes fijas de siempre si effectiveConfig no llega o no es
        // un objeto - ver esa funcion para el detalle completo. Este
        // insert solo ocurre cuando !sessionActivityId (primer intento
        // real), nunca al reutilizar una fila existente por idempotencia.
        config_used: buildConfigUsed(exerciseId, effectiveConfig),
        idempotency_key: idempotencyKey,
      });

    if (sessionActivityError) {
      return { error: `No se pudo crear la actividad de la sesión: ${sessionActivityError.message}` };
    }
  }

  // Mismo razonamiento que config_used arriba: para 'reaction-time' se
  // llama exactamente a la misma funcion de siempre, sin cambios. Rama
  // separada (en vez de un unico `insert` con un resultRow de tipo union)
  // a proposito: el tipo generado de Supabase para "results" no infiere
  // bien una union de dos formas de `metrics` distintas a traves de un
  // ternario - cada rama llama a `.insert()` con un tipo concreto propio.
  if (exerciseId === SIMPLE_REACTION_EXERCISE_ID) {
    const resultRow = buildSimpleReactionResultRow(sessionActivityId, metrics as unknown as SimpleReactionMetrics, userId);
    const { error: resultError } = await supabase.from("results").insert(resultRow);
    if (resultError) {
      return { error: `No se pudo guardar el resultado: ${resultError.message}` };
    }
  } else if (exerciseId === CLICK_TARGETS_ACTIVITY_NAME) {
    // targetLog ya se valido mas arriba (antes de cualquier escritura, en
    // actions.ts), asi que este builder no deberia lanzar en el camino
    // normal - el try/catch es una red de seguridad adicional (no la
    // unica barrera) para que CUALQUIER excepcion inesperada de este
    // builder se convierta en un {error} controlado en vez de propagarse
    // sin tratar, que es justo lo que esta funcion nunca ha hecho en
    // ningun otro camino (ver PlayAttemptResult).
    let resultRow;
    try {
      resultRow = buildClickTargetsResultRow(
        sessionActivityId,
        metrics as unknown as ClickTargetMetrics & { hits: number; accuracyPercent: number; targetLog?: ClickTargetRecordForPersistence[] },
        userId
      );
    } catch (err) {
      return { error: err instanceof Error ? err.message : "No se pudo construir el resultado de Click Targets." };
    }
    const { error: resultError } = await supabase.from("results").insert(resultRow);
    if (resultError) {
      return { error: `No se pudo guardar el resultado: ${resultError.message}` };
    }
  } else if (exerciseId === VISUAL_MEMORY_ACTIVITY_NAME) {
    // Mismo motivo exacto que la rama de Click Targets de arriba.
    let resultRow;
    try {
      resultRow = buildVisualMemoryResultRow(
        sessionActivityId,
        metrics as unknown as VisualMemoryMetrics & { roundsCompleted: number; roundLog?: VisualMemoryRoundRecordForPersistence[] },
        userId
      );
    } catch (err) {
      return { error: err instanceof Error ? err.message : "No se pudo construir el resultado de Visual Memory Precision." };
    }
    const { error: resultError } = await supabase.from("results").insert(resultRow);
    if (resultError) {
      return { error: `No se pudo guardar el resultado: ${resultError.message}` };
    }
  } else {
    const resultRow = buildReactionTimeResultRow(sessionActivityId, metrics as unknown as ReactionTimeMetrics, userId);
    const { error: resultError } = await supabase.from("results").insert(resultRow);
    if (resultError) {
      return { error: `No se pudo guardar el resultado: ${resultError.message}` };
    }
  }

  return { error: null };
}
