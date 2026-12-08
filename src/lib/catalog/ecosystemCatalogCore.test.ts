/**
 * Pruebas de ecosystemCatalogCore.ts y de los registros - test runner
 * nativo de Node (node:test + node:assert/strict), mismo patron que
 * playAttemptCore.test.ts/environmentGuard.test.ts: import dinamico con
 * ruta no literal (TS5097) para los modulos que sí necesitan extension
 * .ts explicita al ser imports de valor.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const corePath = "./ecosystemCatalogCore" + ".ts";
const { buildEcosystemCatalog } = await import(corePath);

const typesPath = "./ecosystemTypes" + ".ts";
const { ECOSYSTEM_MODULE_IDS, RESOURCE_CATEGORY_VALUES, RESOURCE_STATE_VALUES } = await import(typesPath);

const playRegistryPath = "./playRegistry" + ".ts";
const { PLAY_REGISTRY } = await import(playRegistryPath);

const toolsRegistryPath = "./toolsRegistry" + ".ts";
const { TOOLS_REGISTRY } = await import(toolsRegistryPath);

const reactRegistryPath = "./reactRegistry" + ".ts";
const { REACT_REGISTRY } = await import(reactRegistryPath);

const frameRegistryPath = "./frameRegistry" + ".ts";
const { FRAME_REGISTRY } = await import(frameRegistryPath);

const manualRegistryPath = "./manualRegistry" + ".ts";
const { MANUAL_REGISTRY } = await import(manualRegistryPath);

const effectiveConfigPath = "../../app/(portal)/visual-lab/play/effectiveConfig" + ".ts";
const { isValidEffectiveConfig } = await import(effectiveConfigPath);

const ALL_REGISTRIES: Record<string, unknown[]> = {
  play: PLAY_REGISTRY,
  tools: TOOLS_REGISTRY,
  react: REACT_REGISTRY,
  frame: FRAME_REGISTRY,
  manual: MANUAL_REGISTRY,
};

// Valores sinteticos plausibles por nombre de parametro - solo para
// construir un objeto que isValidEffectiveConfig pueda aceptar o
// rechazar, nunca se persisten ni se usan fuera de esta prueba.
const SAMPLE_VALUES: Record<string, unknown> = {
  totalTrials: 10,
  durationSeconds: 30,
  endMode: "repetitions",
  goColor: "#00a651",
  noGoColor: "#d93025",
  targetCount: 8,
  targetColor: "#00a651",
  gridSize: 4,
  stimulusColor: "#00a651",
};

describe("estructura de los registros", () => {
  test("todo recurso declara un moduleId real y pertenece a la lista de su propio modulo", () => {
    for (const [moduleId, registry] of Object.entries(ALL_REGISTRIES)) {
      for (const def of registry as { moduleId: string }[]) {
        assert.ok(ECOSYSTEM_MODULE_IDS.includes(def.moduleId), `moduleId desconocido: ${def.moduleId}`);
        assert.equal(def.moduleId, moduleId, `recurso en el registro equivocado: ${JSON.stringify(def)}`);
      }
    }
  });

  test("toda categoria y estado declarados son valores reconocidos", () => {
    for (const registry of Object.values(ALL_REGISTRIES)) {
      for (const def of registry as { category: string; declaredState: string }[]) {
        assert.ok(RESOURCE_CATEGORY_VALUES.includes(def.category));
        assert.ok(RESOURCE_STATE_VALUES.includes(def.declaredState));
      }
    }
  });
});

describe("buildEcosystemCatalog - degradacion de estado por fila real ausente", () => {
  const MODALITIES = [
    { id: "play", label: "ORION Play", requires_device: false },
    { id: "tools", label: "ORION Tools", requires_device: false },
    { id: "react", label: "ORION React", requires_device: true },
    { id: "frame", label: "ORION Frame", requires_device: true },
    { id: "manual", label: "Actividad manual", requires_device: false },
  ];

  test("Visual Memory Precision se degrada a 'partial' si no existe su fila real", () => {
    const activities = [
      { id: "a1", modality_id: "play", name: "reaction-time" },
      { id: "a2", modality_id: "play", name: "click-targets" },
      // Sin fila "visual-memory-precision" a proposito.
    ];
    const catalog = buildEcosystemCatalog(MODALITIES, activities);
    const play = catalog.find((m: { moduleId: string }) => m.moduleId === "play");
    const vmp = play.resources.find((r: { id: string }) => r.id === "visual-memory-precision");
    assert.equal(vmp.state, "partial");
    assert.equal(vmp.missingActivityCatalogRow, true);

    const reactionTime = play.resources.find((r: { id: string }) => r.id === "reaction-time");
    assert.equal(reactionTime.state, "available");
    assert.equal(reactionTime.missingActivityCatalogRow, false);
  });

  test("Visual Memory Precision pasaria a 'available' si la fila real existiera", () => {
    const activities = [
      { id: "a1", modality_id: "play", name: "reaction-time" },
      { id: "a2", modality_id: "play", name: "click-targets" },
      { id: "a3", modality_id: "play", name: "visual-memory-precision" },
    ];
    const catalog = buildEcosystemCatalog(MODALITIES, activities);
    const play = catalog.find((m: { moduleId: string }) => m.moduleId === "play");
    const vmp = play.resources.find((r: { id: string }) => r.id === "visual-memory-precision");
    assert.equal(vmp.state, "available");
    assert.equal(vmp.missingActivityCatalogRow, false);
  });

  test("Solo GO (sin activityCatalogName) nunca se degrada, aunque no haya fila propia", () => {
    const activities = [{ id: "a1", modality_id: "play", name: "reaction-time" }];
    const catalog = buildEcosystemCatalog(MODALITIES, activities);
    const play = catalog.find((m: { moduleId: string }) => m.moduleId === "play");
    const soloGo = play.resources.find((r: { id: string }) => r.id === "simple-reaction");
    assert.equal(soloGo.state, "available");
  });

  test("un recurso ya conceptual nunca se 'mejora' por tener fila en activity_catalog (react no se contrasta)", () => {
    const activities = [
      { id: "a1", modality_id: "react", name: "flash" },
      { id: "a2", modality_id: "react", name: "stroop" },
    ];
    const catalog = buildEcosystemCatalog(MODALITIES, activities);
    const react = catalog.find((m: { moduleId: string }) => m.moduleId === "react");
    const flash = react.resources.find((r: { id: string }) => r.id === "flash");
    assert.equal(flash.state, "conceptual");
  });

  test("las etiquetas (label/requiresDevice) vienen de core.modalities, nunca inventadas", () => {
    const catalog = buildEcosystemCatalog(MODALITIES, []);
    const react = catalog.find((m: { moduleId: string }) => m.moduleId === "react");
    assert.equal(react.label, "ORION React");
    assert.equal(react.requiresDevice, true);
  });
});

describe("Play - los parametros declarados coinciden con isValidEffectiveConfig real", () => {
  for (const def of PLAY_REGISTRY as { id: string; configParams: { name: string }[] }[]) {
    test(`${def.id}: un objeto construido solo con sus configParams pasa la validacion real`, () => {
      const sample: Record<string, unknown> = {};
      for (const param of def.configParams) {
        assert.ok(
          param.name in SAMPLE_VALUES,
          `falta un valor sintetico para "${param.name}" en SAMPLE_VALUES - añadelo para poder probar este recurso`
        );
        sample[param.name] = SAMPLE_VALUES[param.name];
      }
      assert.equal(
        isValidEffectiveConfig(def.id, sample),
        true,
        `el objeto construido a partir de configParams de "${def.id}" no pasa isValidEffectiveConfig - el registro esta desincronizado con effectiveConfig.ts`
      );
    });
  }
});
