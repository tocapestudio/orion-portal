/**
 * Pruebas aisladas de la logica pura de sessionAuthGate.ts - test runner
 * nativo de Node (node:test + node:assert/strict). Ejecutar con:
 *   node --test "src/app/(portal)/biblioteca/mis-sesiones/sessionAuthGate.test.ts"
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./sessionAuthGate" + ".ts";
const { checkSessionActionAuth } = await import(modulePath);

describe("checkSessionActionAuth", () => {
  test("permite continuar cuando hay un usuario autenticado y ningun error", () => {
    const result = checkSessionActionAuth("user-1", null);
    assert.deepEqual(result, { ok: true, userId: "user-1" });
  });

  test("devuelve StaleSessionResult cuando el error es refresh_token_already_used, incluso con un userId presente", () => {
    const result = checkSessionActionAuth("user-1", "refresh_token_already_used");
    assert.deepEqual(result, {
      ok: false,
      result: { staleSession: true, code: "refresh_token_already_used" },
    });
  });

  test("devuelve result: null cuando no hay usuario ni error (sesion realmente inexistente)", () => {
    const result = checkSessionActionAuth(null, null);
    assert.deepEqual(result, { ok: false, result: null });
  });

  test("devuelve result: null cuando no hay usuario y el error es de otro tipo (no reintentable)", () => {
    const result = checkSessionActionAuth(undefined, "invalid_credentials");
    assert.deepEqual(result, { ok: false, result: null });
  });

  test("prioriza el refresh_token_already_used sobre la ausencia de usuario", () => {
    const result = checkSessionActionAuth(null, "refresh_token_already_used");
    assert.deepEqual(result, {
      ok: false,
      result: { staleSession: true, code: "refresh_token_already_used" },
    });
  });
});
