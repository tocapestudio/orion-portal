/**
 * Pruebas aisladas de la logica pura de sessionForm.ts - test runner
 * nativo de Node (node:test + node:assert/strict). Ejecutar con:
 *   node --test "src/app/(portal)/biblioteca/mis-sesiones/sessionForm.test.ts"
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./sessionForm" + ".ts";
const mod = await import(modulePath);
const {
  buildSessionContentPayload,
  mapSessionErrorsToFields,
  createEmptyBlock,
  addBlock,
  removeBlockAt,
  updateBlockName,
  moveBlock,
  addElement,
  removeElementAt,
  updateElementAt,
  moveElement,
} = mod;

describe("buildSessionContentPayload", () => {
  test("incluye schemaVersion y los valores tal cual, sin validar", () => {
    const block = createEmptyBlock("Calentamiento");
    const payload = buildSessionContentPayload({
      title: "  ",
      description: "Desc",
      program: "PRISMA",
      estimatedDurationMinutes: 20,
      observations: "Obs",
      blocks: [block],
    });
    assert.deepEqual(payload, {
      schemaVersion: 1,
      title: "  ",
      description: "Desc",
      program: "PRISMA",
      estimatedDurationMinutes: 20,
      observations: "Obs",
      blocks: [{ id: block.id, name: "Calentamiento", elements: [] }],
    });
  });

  test("program vacío ('') se normaliza a null", () => {
    const payload = buildSessionContentPayload({
      title: "T",
      description: "",
      program: "",
      estimatedDurationMinutes: null,
      observations: "",
      blocks: [],
    });
    assert.equal((payload as { program: unknown }).program, null);
  });
});

describe("mapSessionErrorsToFields", () => {
  test("enruta errores de campos generales a su campo", () => {
    const errors = [
      { stage: "shape", message: "El nombre de la sesión no puede estar vacío." },
      { stage: "shape", message: "La descripción debe ser texto." },
      { stage: "shape", message: "El programa debe ser PRISMA, AVANZA o KERATOS (o estar vacío)." },
      { stage: "shape", message: "La duración estimada debe ser un número de minutos mayor que cero." },
      { stage: "shape", message: "Las observaciones deben ser texto." },
    ];
    const fieldErrors = mapSessionErrorsToFields(errors);
    assert.equal(fieldErrors.title, errors[0].message);
    assert.equal(fieldErrors.description, errors[1].message);
    assert.equal(fieldErrors.program, errors[2].message);
    assert.equal(fieldErrors.estimatedDurationMinutes, errors[3].message);
    assert.equal(fieldErrors.observations, errors[4].message);
  });

  test("ignora errores de bloques/elementos (no se mapean a un input concreto)", () => {
    const errors = [{ stage: "shape", message: "Bloque 1 · elemento 1: falta el ejercicio referenciado." }];
    assert.deepEqual(mapSessionErrorsToFields(errors), {});
  });

  test("ignora errores que no son de la etapa shape", () => {
    assert.deepEqual(
      mapSessionErrorsToFields([{ stage: "json", message: "El contenido debe ser un objeto JSON." }]),
      {}
    );
  });
});

describe("bloques: addBlock / removeBlockAt / updateBlockName / moveBlock", () => {
  test("addBlock añade un bloque vacío con id único", () => {
    const blocks = addBlock([]);
    assert.equal(blocks.length, 1);
    assert.equal(blocks[0].name, "");
    assert.equal(blocks[0].elements.length, 0);
    assert.equal(typeof blocks[0].id, "string");
    assert.ok(blocks[0].id.length > 0);
  });

  test("removeBlockAt quita el bloque en esa posición", () => {
    const blocks = [createEmptyBlock("A"), createEmptyBlock("B"), createEmptyBlock("C")];
    const result = removeBlockAt(blocks, 1);
    assert.deepEqual(result.map((b: { name: string }) => b.name), ["A", "C"]);
  });

  test("updateBlockName sustituye solo el nombre del bloque indicado", () => {
    const blocks = [createEmptyBlock("A"), createEmptyBlock("B")];
    const result = updateBlockName(blocks, 1, "B renombrado");
    assert.equal(result[0].name, "A");
    assert.equal(result[1].name, "B renombrado");
  });

  test("moveBlock intercambia con el anterior/siguiente, sin salirse de los límites", () => {
    const blocks = [createEmptyBlock("A"), createEmptyBlock("B"), createEmptyBlock("C")];
    const movedUp = moveBlock(blocks, 1, "up");
    assert.deepEqual(movedUp.map((b: { name: string }) => b.name), ["B", "A", "C"]);

    const movedDown = moveBlock(blocks, 1, "down");
    assert.deepEqual(movedDown.map((b: { name: string }) => b.name), ["A", "C", "B"]);

    const noopAtStart = moveBlock(blocks, 0, "up");
    assert.deepEqual(noopAtStart.map((b: { name: string }) => b.name), ["A", "B", "C"]);

    const noopAtEnd = moveBlock(blocks, 2, "down");
    assert.deepEqual(noopAtEnd.map((b: { name: string }) => b.name), ["A", "B", "C"]);
  });

  test("las funciones de bloque no mutan el array original", () => {
    const blocks = [createEmptyBlock("A")];
    const snapshot = JSON.stringify(blocks);
    addBlock(blocks);
    removeBlockAt(blocks, 0);
    updateBlockName(blocks, 0, "Z");
    moveBlock(blocks, 0, "down");
    assert.equal(JSON.stringify(blocks), snapshot);
  });
});

describe("elementos: addElement / removeElementAt / updateElementAt / moveElement", () => {
  test("addElement crea el elemento con la forma por defecto de cada tipo", () => {
    let blocks = [createEmptyBlock("A")];
    blocks = addElement(blocks, 0, "digital_exercise");
    assert.equal(blocks[0].elements[0].type, "digital_exercise");
    assert.equal(blocks[0].elements[0].activityCatalogId, "");
    assert.deepEqual(blocks[0].elements[0].config, { durationSeconds: null, reps: null, series: null });

    blocks = addElement(blocks, 0, "physical_material");
    assert.equal(blocks[0].elements[1].type, "physical_material");
    assert.equal(blocks[0].elements[1].name, "");
    assert.equal(blocks[0].elements[1].materialCatalogId, null);
  });

  test("addElement solo afecta al bloque indicado", () => {
    let blocks = [createEmptyBlock("A"), createEmptyBlock("B")];
    blocks = addElement(blocks, 1, "evaluation");
    assert.equal(blocks[0].elements.length, 0);
    assert.equal(blocks[1].elements.length, 1);
  });

  test("removeElementAt quita solo el elemento indicado de ese bloque", () => {
    let blocks = [createEmptyBlock("A")];
    blocks = addElement(blocks, 0, "digital_exercise");
    blocks = addElement(blocks, 0, "evaluation");
    blocks = removeElementAt(blocks, 0, 0);
    assert.equal(blocks[0].elements.length, 1);
    assert.equal(blocks[0].elements[0].type, "evaluation");
  });

  test("updateElementAt aplica el patch sin tocar otros campos", () => {
    let blocks = [createEmptyBlock("A")];
    blocks = addElement(blocks, 0, "digital_exercise");
    blocks = updateElementAt(blocks, 0, 0, { activityCatalogId: "cat-123", note: "Nota" });
    assert.equal(blocks[0].elements[0].activityCatalogId, "cat-123");
    assert.equal(blocks[0].elements[0].note, "Nota");
    assert.equal(blocks[0].elements[0].type, "digital_exercise");
  });

  test("moveElement reordena dentro del mismo bloque, sin salirse de los límites", () => {
    let blocks = [createEmptyBlock("A")];
    blocks = addElement(blocks, 0, "digital_exercise");
    blocks = addElement(blocks, 0, "evaluation");
    blocks = updateElementAt(blocks, 0, 1, { evaluationTemplateId: "eval-1" });

    const moved = moveElement(blocks, 0, 1, "up");
    assert.equal(moved[0].elements[0].type, "evaluation");
    assert.equal(moved[0].elements[1].type, "digital_exercise");

    const noop = moveElement(blocks, 0, 0, "up");
    assert.equal(noop[0].elements[0].type, "digital_exercise");
  });
});
