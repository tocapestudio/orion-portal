/**
 * Pruebas aisladas de la logica pura de resourceVersions.ts - test
 * runner nativo de Node (node:test + node:assert/strict). Ejecutar con:
 *   node --test "src/app/(portal)/biblioteca/resourceVersions.test.ts"
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./resourceVersions" + ".ts";
const mod = await import(modulePath);
const { assignVersionNumbers, isCurrentVersion, formatShortDate } = mod;

describe("assignVersionNumbers", () => {
  test("numera secuencialmente respetando el orden recibido (1, 2, 3...)", () => {
    const versions = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const numbered = assignVersionNumbers(versions);
    assert.deepEqual(
      numbered.map((v: { versionNumber: number }) => v.versionNumber),
      [1, 2, 3]
    );
    assert.equal(numbered[0].version.id, "a");
    assert.equal(numbered[2].version.id, "c");
  });

  test("no reordena - si el orden recibido está invertido, numera igual (1 al primero)", () => {
    const versions = [{ id: "z" }, { id: "a" }];
    const numbered = assignVersionNumbers(versions);
    assert.equal(numbered[0].version.id, "z");
    assert.equal(numbered[0].versionNumber, 1);
    assert.equal(numbered[1].version.id, "a");
    assert.equal(numbered[1].versionNumber, 2);
  });

  test("lista vacía devuelve lista vacía", () => {
    assert.deepEqual(assignVersionNumbers([]), []);
  });
});

describe("isCurrentVersion", () => {
  test("true solo si coincide con current_version_id", () => {
    assert.equal(isCurrentVersion("v1", "v1"), true);
    assert.equal(isCurrentVersion("v1", "v2"), false);
  });

  test("false si current_version_id es null (nunca por posición)", () => {
    assert.equal(isCurrentVersion("v1", null), false);
  });
});

describe("formatShortDate", () => {
  test("formatea una fecha ISO a es-ES corta (día, mes abreviado, año)", () => {
    const formatted = formatShortDate("2026-11-04T10:00:00.000Z");
    assert.match(formatted, /2026/);
    assert.match(formatted, /\d/);
  });
});
