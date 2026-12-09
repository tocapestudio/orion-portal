import assert from "node:assert/strict";
import { describe, test } from "node:test";

/**
 * Import dinamico con ruta NO literal (mismo motivo documentado en los
 * otros archivos de test de este proyecto: TS5097).
 */
const modulePath = "./retryOnStaleSession" + ".ts";
const { retryOnStaleSession, isStaleSessionResult } = await import(modulePath);

function staleSessionResult() {
  return { staleSession: true, code: "refresh_token_already_used" };
}

describe("isStaleSessionResult", () => {
  test("reconoce exactamente el contrato completo", () => {
    assert.equal(isStaleSessionResult(staleSessionResult()), true);
  });

  test("rechaza un resultado normal sin ninguno de los dos campos", () => {
    assert.equal(isStaleSessionResult({ ok: true, data: [] }), false);
  });

  test("rechaza un resultado que solo tiene code, sin staleSession: true (evita falsos positivos)", () => {
    assert.equal(isStaleSessionResult({ code: "refresh_token_already_used", ok: true }), false);
  });

  test("rechaza un resultado que solo tiene staleSession: true, sin el code exacto", () => {
    assert.equal(isStaleSessionResult({ staleSession: true }), false);
  });

  test("rechaza un code distinto aunque staleSession sea true", () => {
    assert.equal(isStaleSessionResult({ staleSession: true, code: "otro_codigo" }), false);
  });

  test("rechaza null, undefined y valores primitivos", () => {
    assert.equal(isStaleSessionResult(null), false);
    assert.equal(isStaleSessionResult(undefined), false);
    assert.equal(isStaleSessionResult("refresh_token_already_used"), false);
  });
});

describe("retryOnStaleSession", () => {
  test("devuelve el resultado directamente si la primera llamada resuelve un valor normal", async () => {
    let calls = 0;
    const result = await retryOnStaleSession(async (x: number) => {
      calls += 1;
      return x * 2;
    }, 21);

    assert.equal(result, 42);
    assert.equal(calls, 1);
  });

  test("reintenta exactamente una vez si el primer resultado cumple el contrato reintentable, y devuelve el éxito del segundo intento", async () => {
    let calls = 0;
    const result = await retryOnStaleSession(async () => {
      calls += 1;
      if (calls === 1) return staleSessionResult();
      return "ok";
    });

    assert.equal(result, "ok");
    assert.equal(calls, 2);
  });

  test("si el segundo intento también cumple el contrato reintentable, devuelve ese resultado final tal cual (no lo lanza, no inventa éxito)", async () => {
    let calls = 0;
    const result = await retryOnStaleSession(async () => {
      calls += 1;
      return staleSessionResult();
    });

    assert.deepEqual(result, staleSessionResult());
    assert.equal(calls, 2);
  });

  test("no reintenta un resultado normal que por casualidad tiene un campo code con ese mismo valor", async () => {
    let calls = 0;
    const result = await retryOnStaleSession(async () => {
      calls += 1;
      return { code: "refresh_token_already_used", ok: true };
    });

    assert.deepEqual(result, { code: "refresh_token_already_used", ok: true });
    assert.equal(calls, 1);
  });

  test("propaga un error lanzado (throw) inmediatamente, sin inspeccionarlo ni reintentar", async () => {
    let calls = 0;
    await assert.rejects(
      () =>
        retryOnStaleSession(async () => {
          calls += 1;
          throw new Error("otro fallo");
        }),
      /otro fallo/
    );

    assert.equal(calls, 1);
  });

  test("propaga un error lanzado aunque tenga code: refresh_token_already_used (los throws nunca se inspeccionan)", async () => {
    let calls = 0;
    await assert.rejects(() =>
      retryOnStaleSession(async () => {
        calls += 1;
        throw { staleSession: true, code: "refresh_token_already_used" };
      })
    );

    assert.equal(calls, 1);
  });

  test("pasa los argumentos recibidos a cada invocación, incluido el reintento", async () => {
    const seen: Array<[string, number]> = [];
    let calls = 0;
    await retryOnStaleSession(
      async (athleteId: string, attempt: number) => {
        calls += 1;
        seen.push([athleteId, attempt]);
        if (calls === 1) return staleSessionResult();
        return null;
      },
      "athlete-1",
      7
    );

    assert.deepEqual(seen, [
      ["athlete-1", 7],
      ["athlete-1", 7],
    ]);
  });
});
