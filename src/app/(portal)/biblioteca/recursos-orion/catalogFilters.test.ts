/**
 * Pruebas aisladas de catalogFilters.ts - test runner nativo de Node
 * (node:test + node:assert/strict). Ejecutar con:
 *   node --test "src/app/(portal)/biblioteca/recursos-orion/catalogFilters.test.ts"
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./catalogFilters" + ".ts";
const mod = await import(modulePath);
const { filterCatalogResources, sortCatalogResources } = mod;

function resource(overrides: Record<string, unknown> = {}) {
  return {
    id: "id-1",
    title: "Brock Cord oficial",
    resource_type: "ficha",
    availability: "available",
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("filterCatalogResources", () => {
  test("sin filtros ni búsqueda devuelve todo", () => {
    const list = [resource({ id: "a" }), resource({ id: "b" })];
    assert.equal(filterCatalogResources(list, { search: "", type: "all", availability: "all" }).length, 2);
  });

  test("filtra por tipo", () => {
    const list = [resource({ id: "a", resource_type: "ficha" }), resource({ id: "b", resource_type: "session" })];
    const result = filterCatalogResources(list, { search: "", type: "session", availability: "all" });
    assert.deepEqual(result.map((r: { id: string }) => r.id), ["b"]);
  });

  test("filtra por disponibilidad", () => {
    const list = [
      resource({ id: "a", availability: "available" }),
      resource({ id: "b", availability: "coming_soon" }),
    ];
    const result = filterCatalogResources(list, { search: "", type: "all", availability: "coming_soon" });
    assert.deepEqual(result.map((r: { id: string }) => r.id), ["b"]);
  });

  test("busca por título, insensible a mayúsculas/minúsculas", () => {
    const list = [resource({ id: "a", title: "Brock Cord" }), resource({ id: "b", title: "Vector Ball" })];
    const result = filterCatalogResources(list, { search: "brock", type: "all", availability: "all" });
    assert.deepEqual(result.map((r: { id: string }) => r.id), ["a"]);
  });

  test("combina tipo + disponibilidad + búsqueda a la vez", () => {
    const list = [
      resource({ id: "a", resource_type: "ficha", availability: "available", title: "Brock Cord" }),
      resource({ id: "b", resource_type: "ficha", availability: "coming_soon", title: "Brock Cord dos" }),
      resource({ id: "c", resource_type: "session", availability: "available", title: "Brock sesión" }),
    ];
    const result = filterCatalogResources(list, { search: "brock", type: "ficha", availability: "available" });
    assert.deepEqual(result.map((r: { id: string }) => r.id), ["a"]);
  });
});

describe("sortCatalogResources", () => {
  test("ordena por nombre A-Z", () => {
    const list = [resource({ id: "a", title: "Zebra" }), resource({ id: "b", title: "Alpha" })];
    const result = sortCatalogResources(list, "name");
    assert.deepEqual(result.map((r: { id: string }) => r.id), ["b", "a"]);
  });

  test("ordena por más recientes primero", () => {
    const list = [
      resource({ id: "old", created_at: "2026-01-01T00:00:00.000Z" }),
      resource({ id: "new", created_at: "2026-06-01T00:00:00.000Z" }),
    ];
    const result = sortCatalogResources(list, "recent");
    assert.deepEqual(result.map((r: { id: string }) => r.id), ["new", "old"]);
  });

  test("ordena por disponibilidad: available antes de in_development antes de coming_soon", () => {
    const list = [
      resource({ id: "c", availability: "coming_soon" }),
      resource({ id: "a", availability: "available" }),
      resource({ id: "b", availability: "in_development" }),
    ];
    const result = sortCatalogResources(list, "availability");
    assert.deepEqual(result.map((r: { id: string }) => r.id), ["a", "b", "c"]);
  });

  test("ordenación estable: desempata por nombre cuando el criterio principal es igual", () => {
    const list = [
      resource({ id: "a", title: "Zebra", availability: "available" }),
      resource({ id: "b", title: "Alpha", availability: "available" }),
    ];
    const result = sortCatalogResources(list, "availability");
    assert.deepEqual(result.map((r: { id: string }) => r.id), ["b", "a"]);
  });

  test("no muta el array original", () => {
    const list = [resource({ id: "a", title: "Zebra" }), resource({ id: "b", title: "Alpha" })];
    const snapshot = JSON.stringify(list);
    sortCatalogResources(list, "name");
    assert.equal(JSON.stringify(list), snapshot);
  });
});
