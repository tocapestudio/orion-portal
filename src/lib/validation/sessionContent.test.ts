/**
 * Pruebas aisladas de la logica pura de sessionContent.ts - test runner
 * nativo de Node (node:test + node:assert/strict), mismo criterio que
 * resourceContent.test.ts. Ejecutar con:
 *   node --test "src/lib/validation/sessionContent.test.ts"
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./sessionContent" + ".ts";
const mod = await import(modulePath);
const {
  SESSION_PROGRAM_VALUES,
  isValidSessionProgram,
  SESSION_ELEMENT_TYPE_VALUES,
  isValidSessionElementType,
  SESSION_CONTENT_SCHEMA_VERSION,
  migrateSessionContent,
  validateSessionContent,
  isValidSessionContent,
  resolveSessionContent,
} = mod;

function digitalExerciseElement(overrides: Record<string, unknown> = {}) {
  return {
    id: "el-1",
    type: "digital_exercise",
    activityCatalogId: "cat-1",
    config: { durationSeconds: 60, reps: null, series: null },
    note: "Empezar con 800 ms. Si supera el 90%, reducir a 600 ms.",
    ...overrides,
  };
}

function physicalMaterialElement(overrides: Record<string, unknown> = {}) {
  return {
    id: "el-2",
    type: "physical_material",
    name: "Brock Cord",
    materialCatalogId: null,
    config: { durationSeconds: null, reps: null, series: 3 },
    note: "",
    ...overrides,
  };
}

function validBlock(overrides: Record<string, unknown> = {}) {
  return {
    id: "block-1",
    name: "Calentamiento",
    elements: [digitalExerciseElement()],
    ...overrides,
  };
}

function validSessionPayload(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: SESSION_CONTENT_SCHEMA_VERSION,
    title: "Sesión de seguimiento ocular",
    description: "Rutina base de calentamiento visual",
    program: "PRISMA",
    estimatedDurationMinutes: 30,
    observations: "Ajustar según fatiga del jugador",
    blocks: [validBlock()],
    ...overrides,
  };
}

describe("program / element type", () => {
  test("SESSION_PROGRAM_VALUES contiene exactamente los 3 programas", () => {
    assert.deepEqual([...SESSION_PROGRAM_VALUES], ["PRISMA", "AVANZA", "KERATOS"]);
  });

  test("isValidSessionProgram acepta valores válidos y rechaza el resto", () => {
    for (const v of SESSION_PROGRAM_VALUES) assert.equal(isValidSessionProgram(v), true);
    assert.equal(isValidSessionProgram("OTRO"), false);
    assert.equal(isValidSessionProgram(null), false);
  });

  test("SESSION_ELEMENT_TYPE_VALUES contiene los 4 tipos de elemento", () => {
    assert.deepEqual(
      [...SESSION_ELEMENT_TYPE_VALUES],
      ["digital_exercise", "evaluation", "resource_reference", "physical_material"]
    );
  });

  test("isValidSessionElementType acepta valores válidos y rechaza el resto", () => {
    for (const v of SESSION_ELEMENT_TYPE_VALUES) assert.equal(isValidSessionElementType(v), true);
    assert.equal(isValidSessionElementType("otro"), false);
  });
});

describe("validateSessionContent - sesión válida", () => {
  test("acepta una sesión completa y recorta title/description/observations", () => {
    const result = validateSessionContent(validSessionPayload({ title: "  Con espacios  " }));
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.content.title, "Con espacios");
      assert.equal(result.content.schemaVersion, SESSION_CONTENT_SCHEMA_VERSION);
      assert.equal(result.content.blocks.length, 1);
    }
  });

  test("acepta blocks vacío (sesión en borrador sin bloques todavía)", () => {
    assert.equal(validateSessionContent(validSessionPayload({ blocks: [] })).valid, true);
  });

  test("program/estimatedDurationMinutes/description/observations son opcionales (ausentes o vacíos)", () => {
    const minimal = validSessionPayload();
    delete (minimal as Record<string, unknown>).description;
    delete (minimal as Record<string, unknown>).program;
    delete (minimal as Record<string, unknown>).estimatedDurationMinutes;
    delete (minimal as Record<string, unknown>).observations;
    const result = validateSessionContent(minimal);
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.content.description, "");
      assert.equal(result.content.program, null);
      assert.equal(result.content.estimatedDurationMinutes, null);
      assert.equal(result.content.observations, "");
    }
  });

  test("acepta una sesión pasada como string JSON", () => {
    assert.equal(validateSessionContent(JSON.stringify(validSessionPayload())).valid, true);
  });
});

describe("validateSessionContent - campos obligatorios", () => {
  test("título vacío es inválido", () => {
    const result = validateSessionContent(validSessionPayload({ title: "" }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.errors[0].message, /nombre de la sesión/i);
  });

  test("program no soportado es inválido", () => {
    assert.equal(validateSessionContent(validSessionPayload({ program: "OTRO" })).valid, false);
  });

  test("estimatedDurationMinutes negativo o cero es inválido", () => {
    assert.equal(validateSessionContent(validSessionPayload({ estimatedDurationMinutes: 0 })).valid, false);
    assert.equal(validateSessionContent(validSessionPayload({ estimatedDurationMinutes: -5 })).valid, false);
  });

  test("blocks que no es un array es inválido", () => {
    assert.equal(validateSessionContent(validSessionPayload({ blocks: "no-array" })).valid, false);
  });

  test("un bloque sin nombre es inválido", () => {
    const result = validateSessionContent(validSessionPayload({ blocks: [validBlock({ name: "" })] }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.errors[0].message, /nombre del bloque/i);
  });

  test("un bloque con elements que no es array es inválido", () => {
    assert.equal(
      validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: "no-array" })] })).valid,
      false
    );
  });
});

describe("validateSessionContent - elementos por tipo", () => {
  test("digital_exercise sin activityCatalogId es inválido", () => {
    const el = digitalExerciseElement();
    delete (el as Record<string, unknown>).activityCatalogId;
    const result = validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: [el] })] }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.errors[0].message, /ejercicio referenciado/i);
  });

  test("evaluation sin evaluationTemplateId es inválido", () => {
    const el = { id: "el-3", type: "evaluation", config: {}, note: "" };
    const result = validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: [el] })] }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.errors[0].message, /evaluación referenciada/i);
  });

  test("evaluation con evaluationTemplateId es válido", () => {
    const el = { id: "el-3", type: "evaluation", evaluationTemplateId: "eval-1", config: {}, note: "" };
    assert.equal(
      validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: [el] })] })).valid,
      true
    );
  });

  test("resource_reference sin resourceId es inválido", () => {
    const el = { id: "el-4", type: "resource_reference", config: {}, note: "" };
    const result = validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: [el] })] }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.errors[0].message, /ficha referenciada/i);
  });

  test("resource_reference con resourceId es válido", () => {
    const el = { id: "el-4", type: "resource_reference", resourceId: "res-1", config: {}, note: "" };
    assert.equal(
      validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: [el] })] })).valid,
      true
    );
  });

  test("physical_material sin name es inválido", () => {
    const el = physicalMaterialElement({ name: "" });
    const result = validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: [el] })] }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.errors[0].message, /material físico necesita un nombre/i);
  });

  test("physical_material con materialCatalogId null es válido (referencia preparada, sin catálogo todavía)", () => {
    const result = validateSessionContent(
      validSessionPayload({ blocks: [validBlock({ elements: [physicalMaterialElement()] })] })
    );
    assert.equal(result.valid, true);
    if (result.valid) {
      const el = result.content.blocks[0].elements[0];
      assert.equal(el.type, "physical_material");
      if (el.type === "physical_material") assert.equal(el.materialCatalogId, null);
    }
  });

  test("tipo de elemento no reconocido es inválido", () => {
    const el = { id: "el-5", type: "unknown_type", config: {}, note: "" };
    assert.equal(
      validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: [el] })] })).valid,
      false
    );
  });

  test("config con valores no numéricos es inválida", () => {
    const el = digitalExerciseElement({ config: { durationSeconds: "sixty" } });
    assert.equal(
      validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: [el] })] })).valid,
      false
    );
  });

  test("elemento sin id es inválido", () => {
    const el = digitalExerciseElement({ id: "" });
    assert.equal(
      validateSessionContent(validSessionPayload({ blocks: [validBlock({ elements: [el] })] })).valid,
      false
    );
  });
});

describe("validateSessionContent - JSON y versión de esquema", () => {
  test("JSON malformado es inválido en la etapa json", () => {
    const result = validateSessionContent("{ title: sin comillas }");
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors[0].stage, "json");
  });

  test("un array en vez de un objeto es inválido en la etapa json", () => {
    assert.equal(validateSessionContent([1, 2, 3]).valid, false);
  });

  test("schemaVersion no soportada es inválida en la etapa schemaVersion", () => {
    const result = validateSessionContent(validSessionPayload({ schemaVersion: 999 }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors[0].stage, "schemaVersion");
  });
});

describe("isValidSessionContent / resolveSessionContent / migrateSessionContent", () => {
  test("isValidSessionContent es un atajo booleano equivalente", () => {
    assert.equal(isValidSessionContent(validSessionPayload()), true);
    assert.equal(isValidSessionContent(validSessionPayload({ title: "" })), false);
  });

  test("resolveSessionContent devuelve el contenido en éxito y null en fallo", () => {
    assert.notEqual(resolveSessionContent(validSessionPayload()), null);
    assert.equal(resolveSessionContent(validSessionPayload({ title: "" })), null);
  });

  test("migrateSessionContent es identidad para la versión actual", () => {
    const payload = validSessionPayload();
    assert.deepEqual(migrateSessionContent(payload), payload);
  });

  test("migrateSessionContent no revienta con valores no-objeto", () => {
    assert.equal(migrateSessionContent(null), null);
    assert.equal(migrateSessionContent("texto"), "texto");
  });
});
