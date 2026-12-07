/**
 * Pruebas de runSubmitPlayAttempt() - test runner nativo de Node
 * (node:test + node:assert/strict), mismo patron de cliente Supabase
 * simulado ya usado en src/lib/data/athletes.test.ts.
 *
 * Import dinamico con ruta NO literal (mismo motivo documentado en los
 * otros archivos de test de este proyecto: TS5097).
 *
 * ALCANCE REAL, para no confundirlo con una prueba de integracion contra
 * una base de datos real:
 *
 * Este archivo prueba la LOGICA DE APLICACION de runSubmitPlayAttempt
 * (el orden de comprobaciones, que caminos llegan a escribir y cuales
 * no, que se reutiliza en vez de duplicar) usando un cliente Supabase
 * COMPLETAMENTE SIMULADO: cada `.from(tabla)` devuelve una respuesta
 * enlatada, nunca consulta una base de datos real.
 *
 * QUE SI DEMUESTRA: que la comprobacion de relacion profesional-atleta
 * (getMyActiveAthleteIds) se ejecuta ANTES que cualquier lectura de
 * idempotencia o escritura, que un resultado no autorizado produce CERO
 * llamadas de `.insert()`, y que la recuperacion de escritura parcial /
 * el camino idempotente no repiten filas que ya existen - es decir, que
 * el CODIGO AÑADIDO en el fix de seguridad esta correctamente cableado.
 *
 * QUE NO DEMUESTRA: NADA sobre RLS real, sobre como se comportan de
 * verdad las policies de Postgres (`admin todo sessions/.../results`,
 * `is_professional_of_athlete`), sobre el formato real de los errores de
 * PostgREST, ni sobre condiciones de carrera reales (el cliente simulado
 * es sincrono y determinista). Verificar eso exige una base de datos
 * Postgres real - fuera de alcance de este archivo, ver el informe de la
 * tarea que motivo esta extraccion.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./playAttemptCore" + ".ts";
const { runSubmitPlayAttempt } = await import(modulePath);

/**
 * Cliente Supabase simulado minimo: cada `.from(tabla)` inicia una
 * cadena que registra la tabla y la operacion real (`select` por
 * defecto, `insert` si se llama `.insert()`) en `calls`, EN EL ORDEN
 * REAL en que el codigo las ejecuta - esto es lo que permite comprobar
 * que la autorizacion se consulta ANTES que cualquier otra tabla, no
 * solo que el resultado final sea el esperado. La resolucion real
 * ocurre en `.then()` (se dispara con cualquier `await` de la cadena,
 * haya o no un metodo terminal explicito como `.single()`/
 * `.maybeSingle()`/`.limit()` de por medio - todos ellos son no-op aqui,
 * igual que en el cliente real de Supabase) - consume la SIGUIENTE
 * respuesta enlatada de `responses[`${tabla}:${operacion}`]`.
 */
function makeFakeSupabase(responses: Record<string, Array<{ data?: unknown; error?: unknown }>>) {
  const calls: Array<{ table: string; op: "select" | "insert"; payload?: unknown }> = [];

  function from(table: string) {
    let op: "select" | "insert" = "select";
    let insertPayload: unknown;

    const chain = {
      select: () => chain,
      insert: (payload: unknown) => {
        op = "insert";
        insertPayload = payload;
        return chain;
      },
      eq: () => chain,
      limit: () => chain,
      maybeSingle: () => chain,
      single: () => chain,
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => {
        calls.push({ table, op, payload: insertPayload });
        const key = `${table}:${op}`;
        const queue = responses[key];
        const response = queue && queue.length > 0 ? queue.shift() : { data: null, error: null };
        return Promise.resolve(response).then(resolve, reject);
      },
    };
    return chain;
  }

  return { from, calls };
}

/** Metricas minimas validas para buildReactionTimeResultRow - mismo
 * exerciseId ('reaction-time') en los 6 escenarios, para no mezclar la
 * logica de autorizacion/idempotencia (lo que prueba este archivo) con
 * las ramas especificas de Click Targets/Visual Memory (ya cubiertas,
 * si hiciera falta, por otros archivos). */
const FAKE_METRICS = {
  reactionTimes: [250, 300],
  accuracyPercent: 90,
  totalTrials: 10,
  falseAlarms: 1,
  misses: 0,
};

describe("runSubmitPlayAttempt - autorizacion antes de idempotencia/escritura", () => {
  test("1. profesional con relacion activa -> guarda correctamente (sin idempotencyKey)", async () => {
    const { from, calls } = makeFakeSupabase({
      "athlete_professional:select": [{ data: [{ athlete_id: "ATH1" }], error: null }],
      "sessions:insert": [{ data: { id: "SESSION1" }, error: null }],
      "activity_catalog:select": [{ data: { id: "ACT1" }, error: null }],
      "session_activities:insert": [{ data: null, error: null }],
      "results:insert": [{ data: null, error: null }],
    });

    const result = await runSubmitPlayAttempt(
      { from } as never,
      "PRO1",
      "ATH1",
      "reaction-time",
      FAKE_METRICS,
      "completed",
      null,
      undefined
    );

    assert.deepEqual(result, { error: null });
    assert.ok(calls.some((c) => c.table === "sessions" && c.op === "insert"));
    assert.ok(calls.some((c) => c.table === "session_activities" && c.op === "insert"));
    assert.ok(calls.some((c) => c.table === "results" && c.op === "insert"));
  });

  test("2. admin SIN relacion activa -> rechaza, CERO escrituras, y la autorizacion se consulta antes que cualquier otra tabla", async () => {
    const { from, calls } = makeFakeSupabase({
      "athlete_professional:select": [{ data: [], error: null }], // sin relacion, independientemente del rol
    });

    const result = await runSubmitPlayAttempt(
      { from } as never,
      "ADMIN_SIN_RELACION",
      "ATH1",
      "reaction-time",
      FAKE_METRICS,
      "completed",
      "idem-key-1", // con idempotencyKey, para demostrar que ni siquiera esa lectura llega a ejecutarse
      undefined
    );

    assert.deepEqual(result, { error: "No tienes una relación profesional activa con este deportista." });
    // Cero llamadas a cualquier tabla que no sea la propia comprobacion de autorizacion.
    assert.deepEqual(calls, [{ table: "athlete_professional", op: "select", payload: undefined }]);
  });

  test("3. atleta inexistente o inaccesible -> mismo rechazo que el caso admin (es literalmente el mismo guard: athleteIds.includes(id) es false en ambos), cero escrituras", async () => {
    const { from, calls } = makeFakeSupabase({
      "athlete_professional:select": [{ data: [{ athlete_id: "OTRO_ATLETA_DISTINTO" }], error: null }],
    });

    const result = await runSubmitPlayAttempt(
      { from } as never,
      "PRO1",
      "ATH_NO_EXISTE",
      "reaction-time",
      FAKE_METRICS,
      "completed",
      null,
      undefined
    );

    assert.deepEqual(result, { error: "No tienes una relación profesional activa con este deportista." });
    assert.deepEqual(calls, [{ table: "athlete_professional", op: "select", payload: undefined }]);
  });

  test("4. reintento idempotente legitimo -> no duplica resultados (los 3 eslabones ya existen)", async () => {
    const { from, calls } = makeFakeSupabase({
      "athlete_professional:select": [{ data: [{ athlete_id: "ATH1" }], error: null }],
      "sessions:select": [{ data: { id: "SESSION1", status: "completed" }, error: null }],
      "session_activities:select": [{ data: { id: "ACT_ROW1" }, error: null }],
      "results:select": [{ data: [{ id: "RESULT1" }], error: null }],
    });

    const result = await runSubmitPlayAttempt(
      { from } as never,
      "PRO1",
      "ATH1",
      "reaction-time",
      FAKE_METRICS,
      "completed",
      "idem-key-2",
      undefined
    );

    assert.deepEqual(result, { error: null });
    // Exito idempotente real: NINGUN insert, en ninguna de las 3 tablas.
    assert.ok(!calls.some((c) => c.op === "insert"));
  });

  test("5. recuperacion de escritura parcial -> completa SOLO lo que falta (session_activities+results), nunca repite sessions", async () => {
    const { from, calls } = makeFakeSupabase({
      "athlete_professional:select": [{ data: [{ athlete_id: "ATH1" }], error: null }],
      "sessions:select": [{ data: { id: "SESSION1", status: "completed" }, error: null }], // sessions YA existe
      "session_activities:select": [{ data: null, error: null }], // session_activities NO existe todavia
      "activity_catalog:select": [{ data: { id: "ACT1" }, error: null }],
      "session_activities:insert": [{ data: null, error: null }],
      "results:insert": [{ data: null, error: null }],
    });

    const result = await runSubmitPlayAttempt(
      { from } as never,
      "PRO1",
      "ATH1",
      "reaction-time",
      FAKE_METRICS,
      "completed",
      "idem-key-3",
      undefined
    );

    assert.deepEqual(result, { error: null });
    assert.ok(!calls.some((c) => c.table === "sessions" && c.op === "insert"), "sessions NO debe volver a crearse");
    assert.ok(calls.some((c) => c.table === "session_activities" && c.op === "insert"), "session_activities SI debe completarse");
    assert.ok(calls.some((c) => c.table === "results" && c.op === "insert"), "results SI debe completarse");
  });

  test("6. fallo real de la consulta de autorizacion (red/consulta) -> rechaza y no escribe nada, nunca se interpreta como 'no accesible'", async () => {
    const { from, calls } = makeFakeSupabase({
      "athlete_professional:select": [{ data: null, error: { message: "connection failed" } }],
    });

    const result = await runSubmitPlayAttempt(
      { from } as never,
      "PRO1",
      "ATH1",
      "reaction-time",
      FAKE_METRICS,
      "completed",
      null,
      undefined
    );

    // getMyActiveAthleteIds lanza el error CRUDO de Supabase (un objeto
    // plano {message}, NO una instancia de Error - mismo comportamiento
    // ya verificado en athletes.test.ts) - el catch de runSubmitPlayAttempt
    // solo usa err.message si `err instanceof Error`, asi que para este
    // objeto plano cae al mensaje generico de fallback, NUNCA al mensaje
    // de "no autorizado" (ese seria incorrecto: esto es un fallo real, no
    // una decision de "no accesible").
    assert.deepEqual(result, { error: "No se pudo verificar el acceso al deportista." });
    // Mismo criterio que el escenario 2: cero escrituras, ni siquiera la propia comprobacion de idempotencia llega a ejecutarse.
    assert.deepEqual(calls, [{ table: "athlete_professional", op: "select", payload: undefined }]);
  });
});
