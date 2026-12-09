/**
 * Pruebas aisladas de la logica pura de resourceContent.ts - test
 * runner nativo de Node (node:test + node:assert/strict), mismo
 * criterio que optotiposConfig.test.ts. Ejecutar con:
 *   node --test "src/lib/validation/resourceContent.test.ts"
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./resourceContent" + ".ts";
const mod = await import(modulePath);
const {
  RESOURCE_TYPE_VALUES,
  isValidResourceType,
  RESOURCE_STATUS_VALUES,
  isValidResourceStatus,
  isEditableResourceStatus,
  FICHA_CONTENT_SCHEMA_VERSION,
  migrateFichaContent,
  validateFichaContent,
  isValidFichaContent,
  resolveFichaContent,
} = mod;

function validFichaPayload(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: FICHA_CONTENT_SCHEMA_VERSION,
    title: "Seguimiento horizontal con lápiz",
    objective: "Mejorar la precisión del seguimiento ocular horizontal.",
    material: "Lápiz o puntero",
    instructions: "Sentar al paciente a 40cm, mover el estímulo lentamente.",
    steps: ["Posicionar al paciente", "Mover el estímulo de lado a lado", "Registrar observaciones"],
    ...overrides,
  };
}

describe("resource_type / status", () => {
  test("RESOURCE_TYPE_VALUES contiene exactamente los tres tipos de la migración", () => {
    assert.deepEqual([...RESOURCE_TYPE_VALUES], ["ficha", "session", "physical_material"]);
  });

  test("isValidResourceType acepta los valores válidos", () => {
    for (const v of RESOURCE_TYPE_VALUES) assert.equal(isValidResourceType(v), true);
  });

  test("isValidResourceType rechaza valores no permitidos", () => {
    assert.equal(isValidResourceType("exercise"), false);
    assert.equal(isValidResourceType(""), false);
    assert.equal(isValidResourceType(null), false);
    assert.equal(isValidResourceType(123), false);
  });

  test("RESOURCE_STATUS_VALUES contiene exactamente los tres estados de la migración", () => {
    assert.deepEqual([...RESOURCE_STATUS_VALUES], ["draft", "ready", "archived"]);
  });

  test("isValidResourceStatus acepta los valores válidos", () => {
    for (const v of RESOURCE_STATUS_VALUES) assert.equal(isValidResourceStatus(v), true);
  });

  test("isValidResourceStatus rechaza valores no permitidos", () => {
    assert.equal(isValidResourceStatus("published"), false);
    assert.equal(isValidResourceStatus(undefined), false);
  });

  test("isEditableResourceStatus acepta draft y ready, rechaza archived", () => {
    assert.equal(isEditableResourceStatus("draft"), true);
    assert.equal(isEditableResourceStatus("ready"), true);
    assert.equal(isEditableResourceStatus("archived"), false);
  });
});

describe("validateFichaContent - ficha válida", () => {
  test("acepta una ficha completa y devuelve el contenido recortado (trim)", () => {
    const result = validateFichaContent(validFichaPayload({ title: "  Con espacios  " }));
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.content.title, "Con espacios");
      assert.equal(result.content.schemaVersion, FICHA_CONTENT_SCHEMA_VERSION);
      assert.equal(result.content.steps.length, 3);
    }
  });

  test("acepta una ficha pasada como string JSON (no solo objeto ya parseado)", () => {
    const result = validateFichaContent(JSON.stringify(validFichaPayload()));
    assert.equal(result.valid, true);
  });

  test("material vacío o ausente es válido (decisión documentada: opcional)", () => {
    const sinMaterial = { ...validFichaPayload() };
    delete (sinMaterial as Record<string, unknown>).material;
    assert.equal(validateFichaContent(sinMaterial).valid, true);
    assert.equal(validateFichaContent(validFichaPayload({ material: "" })).valid, true);
  });
});

describe("validateFichaContent - campos obligatorios", () => {
  test("título vacío es inválido (etapa shape)", () => {
    const result = validateFichaContent(validFichaPayload({ title: "" }));
    assert.equal(result.valid, false);
    if (!result.valid) {
      assert.equal(result.errors[0].stage, "shape");
      assert.match(result.errors[0].message, /título/i);
    }
  });

  test("título solo espacios es inválido", () => {
    assert.equal(validateFichaContent(validFichaPayload({ title: "   " })).valid, false);
  });

  test("objetivo vacío es inválido", () => {
    const result = validateFichaContent(validFichaPayload({ objective: "" }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.errors[0].message, /objetivo/i);
  });

  test("instrucciones vacías son inválidas", () => {
    assert.equal(validateFichaContent(validFichaPayload({ instructions: "" })).valid, false);
  });

  test("pasos vacíos (array vacío) son inválidos", () => {
    const result = validateFichaContent(validFichaPayload({ steps: [] }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.errors[0].message, /pasos/i);
  });

  test("pasos con un elemento vacío son inválidos", () => {
    assert.equal(validateFichaContent(validFichaPayload({ steps: ["Paso 1", "   "] })).valid, false);
  });

  test("pasos que no son un array son inválidos", () => {
    assert.equal(validateFichaContent(validFichaPayload({ steps: "Paso único" })).valid, false);
  });

  test("acumula varios errores de forma (no se detiene en el primero)", () => {
    const result = validateFichaContent(validFichaPayload({ title: "", objective: "", steps: [] }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors.length, 3);
  });
});

describe("validateFichaContent - JSON y versión de esquema", () => {
  test("JSON malformado (string no parseable) es inválido en la etapa json", () => {
    const result = validateFichaContent("{ title: sin comillas }");
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors[0].stage, "json");
  });

  test("un array en vez de un objeto es inválido en la etapa json", () => {
    const result = validateFichaContent([1, 2, 3]);
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors[0].stage, "json");
  });

  test("null es inválido en la etapa json", () => {
    const result = validateFichaContent(null);
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors[0].stage, "json");
  });

  test("schemaVersion no soportada es inválida en la etapa schemaVersion", () => {
    const result = validateFichaContent(validFichaPayload({ schemaVersion: 999 }));
    assert.equal(result.valid, false);
    if (!result.valid) {
      assert.equal(result.errors[0].stage, "schemaVersion");
      assert.match(result.errors[0].message, /versión de esquema/i);
    }
  });

  test("schemaVersion ausente es inválida en la etapa schemaVersion", () => {
    const sinVersion = { ...validFichaPayload() };
    delete (sinVersion as Record<string, unknown>).schemaVersion;
    const result = validateFichaContent(sinVersion);
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors[0].stage, "schemaVersion");
  });
});

describe("isValidFichaContent / resolveFichaContent / migrateFichaContent", () => {
  test("isValidFichaContent es un atajo booleano equivalente a validateFichaContent", () => {
    assert.equal(isValidFichaContent(validFichaPayload()), true);
    assert.equal(isValidFichaContent(validFichaPayload({ title: "" })), false);
  });

  test("resolveFichaContent devuelve el contenido en éxito y null en fallo", () => {
    assert.notEqual(resolveFichaContent(validFichaPayload()), null);
    assert.equal(resolveFichaContent(validFichaPayload({ steps: [] })), null);
  });

  test("migrateFichaContent es identidad para la versión actual", () => {
    const payload = validFichaPayload();
    assert.deepEqual(migrateFichaContent(payload), payload);
  });

  test("migrateFichaContent no revienta con valores no-objeto", () => {
    assert.equal(migrateFichaContent(null), null);
    assert.equal(migrateFichaContent("texto"), "texto");
  });
});
