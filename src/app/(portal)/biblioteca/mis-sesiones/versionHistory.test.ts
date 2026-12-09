/**
 * Pruebas aisladas de la logica pura de versionHistory.ts (diff de
 * sesión) - test runner nativo de Node (node:test + node:assert/strict).
 * assignVersionNumbers/isCurrentVersion/formatShortDate (genéricas) ya
 * se prueban una sola vez en biblioteca/resourceVersions.test.ts.
 * Ejecutar con:
 *   node --test "src/app/(portal)/biblioteca/mis-sesiones/versionHistory.test.ts"
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./versionHistory" + ".ts";
const mod = await import(modulePath);
const { diffSessionContent, formatShortDate } = mod;

function session(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 1,
    title: "Sesión",
    description: "Desc",
    program: "PRISMA",
    estimatedDurationMinutes: 30,
    observations: "Obs",
    blocks: [{ id: "b1", name: "Bloque 1", elements: [] }],
    ...overrides,
  };
}

describe("formatShortDate (reexportado desde resourceVersions.ts)", () => {
  test("sigue disponible desde este módulo", () => {
    assert.match(formatShortDate("2026-11-04T10:00:00.000Z"), /2026/);
  });
});

describe("diffSessionContent", () => {
  test("ningún campo difiere entre contenidos idénticos", () => {
    const a = session();
    const b = session();
    assert.deepEqual(diffSessionContent(a, b), {
      title: false,
      description: false,
      program: false,
      estimatedDurationMinutes: false,
      observations: false,
      blocks: false,
    });
  });

  test("detecta un único campo de texto distinto", () => {
    const diff = diffSessionContent(session(), session({ description: "Otra desc" }));
    assert.equal(diff.description, true);
    assert.equal(diff.title, false);
  });

  test("detecta cambio de programa (incluido null)", () => {
    assert.equal(diffSessionContent(session(), session({ program: "AVANZA" })).program, true);
    assert.equal(diffSessionContent(session(), session({ program: null })).program, true);
  });

  test("detecta cambios en los bloques (añadido/eliminado/reordenado/reconfigurado)", () => {
    const a = session();
    assert.equal(
      diffSessionContent(a, session({ blocks: [{ id: "b1", name: "Bloque 1", elements: [] }, { id: "b2", name: "Bloque 2", elements: [] }] })).blocks,
      true
    );
    assert.equal(diffSessionContent(a, session({ blocks: [] })).blocks, true);
    assert.equal(
      diffSessionContent(a, session({ blocks: [{ id: "b1", name: "Bloque renombrado", elements: [] }] })).blocks,
      true
    );
    assert.equal(diffSessionContent(a, session()).blocks, false);
  });

  test("detecta varios campos distintos a la vez", () => {
    const diff = diffSessionContent(session(), session({ title: "Otro título", estimatedDurationMinutes: 45 }));
    assert.equal(diff.title, true);
    assert.equal(diff.estimatedDurationMinutes, true);
    assert.equal(diff.description, false);
  });
});
