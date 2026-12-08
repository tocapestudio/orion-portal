/**
 * Registro descriptivo de ORION Play - 4 ejercicios reales, confirmados
 * en la auditoria previa (file:line citado en cada entrada). Importa
 * los identificadores de ejercicio REALES desde effectiveConfig.ts
 * (unica fuente de verdad para esos strings, ver ese archivo) en vez
 * de repetirlos como literales sueltos.
 *
 * LIMITACION DECLARADA (derivacion de parametros, Play): a diferencia
 * de toolsRegistry.ts, aqui NO fue posible derivar `configParams` por
 * `keyof` de la interfaz real - `ExerciseConfig` esta definida de forma
 * NO EXPORTADA, local a cada componente de ejercicio (p.ej.
 * `interface ExerciseConfig` en
 * src/components/orionPlayV2/exercises/ReactionTimeExercise.tsx:226,
 * SimpleReactionExercise.tsx:212, ClickTargetsExercise.tsx:269,
 * VisualMemoryExercise.tsx:332) - exportarlas habria exigido modificar
 * esos 4 archivos de ejercicio, fuera del alcance autorizado de esta
 * fase ("no tocar archivos ajenos a esta fase"). En su lugar, cada
 * lista de `configParams` de abajo se apoya en los nombres de campo que
 * SI estan exportados y activos en tiempo de ejecucion:
 * `isValidEffectiveConfig` (effectiveConfig.ts) - la propia funcion que
 * valida la configuracion real antes de persistirla. La prueba
 * ecosystemCatalogCore.test.ts construye, para cada entrada de aqui, un
 * objeto sintetico con EXACTAMENTE estos nombres de campo y comprueba
 * que `isValidEffectiveConfig` lo acepta - si esa funcion cambia sus
 * campos requeridos algun dia sin actualizar este registro, esa prueba
 * empieza a fallar. Es una comprobacion en tiempo de EJECUCION (via
 * test), no en tiempo de compilacion como en Tools - limitacion real,
 * documentada tal cual se pidio.
 */

// Ruta RELATIVA (no el alias @/) a proposito - mismo motivo exacto
// documentado en playAttemptCore.ts: node --test no resuelve el alias
// de TypeScript, solo rutas relativas reales. Extension .ts explicita
// por el mismo motivo (import de VALOR, no de tipo).
import {
  REACTION_TIME_ACTIVITY_NAME,
  SIMPLE_REACTION_EXERCISE_ID,
  CLICK_TARGETS_ACTIVITY_NAME,
  VISUAL_MEMORY_ACTIVITY_NAME,
} from "../../app/(portal)/visual-lab/play/effectiveConfig.ts";
import type { EcosystemResourceDefinition } from "./ecosystemTypes.ts";

export const PLAY_REGISTRY: EcosystemResourceDefinition[] = [
  {
    id: REACTION_TIME_ACTIVITY_NAME,
    moduleId: "play",
    category: "exercise",
    title: "Go/No Go",
    description: "Ejercicio de tiempo de reaccion con estimulos Go/No-Go.",
    // Ruta de demo real, confirmada en DEMO_EXERCISE_IDS
    // (visual-lab/play/[exerciseId]/demo/page.tsx:20) - nunca persiste,
    // asi que sigue siendo honesto enlazarla aunque el guardado real
    // dependa de una sesion de atleta real.
    href: "/visual-lab/play/reaction-time/demo",
    activityCatalogName: REACTION_TIME_ACTIVITY_NAME,
    // Tiene fila real en core.activity_catalog (modality_id='play',
    // name='reaction-time', confirmado por consulta directa) y guardado
    // funcional de principio a fin (playAttemptCore.ts:318,415-421).
    declaredState: "available",
    configParams: [
      { name: "totalTrials", type: "número" },
      { name: "durationSeconds", type: "número" },
      { name: "endMode", type: "'repetitions' | 'time'" },
      { name: "goColor", type: "color" },
      { name: "noGoColor", type: "color" },
    ],
  },
  {
    id: CLICK_TARGETS_ACTIVITY_NAME,
    moduleId: "play",
    category: "exercise",
    title: "Click Targets",
    description: "Ejercicio de precision y velocidad pulsando objetivos en pantalla.",
    href: "/visual-lab/play/click-targets/demo",
    activityCatalogName: CLICK_TARGETS_ACTIVITY_NAME,
    // Fila propia real en activity_catalog (confirmado), guardado
    // funcional (playAttemptCore.ts:314-317,377-398).
    declaredState: "available",
    configParams: [
      { name: "targetCount", type: "número" },
      { name: "durationSeconds", type: "número" },
      { name: "endMode", type: "'repetitions' | 'time'" },
      { name: "targetColor", type: "color" },
    ],
  },
  {
    id: VISUAL_MEMORY_ACTIVITY_NAME,
    moduleId: "play",
    category: "exercise",
    title: "Visual Memory Precision",
    description: "Ejercicio de memoria visual sobre una cuadricula de estimulos.",
    href: "/visual-lab/play/visual-memory-precision/demo",
    activityCatalogName: VISUAL_MEMORY_ACTIVITY_NAME,
    // Declarado "available" a proposito: el agregador (ver
    // ecosystemCatalogCore.ts) lo DEGRADA automaticamente a "partial" al
    // comprobar que hoy NO existe ninguna fila real
    // modality_id='play'/name='visual-memory-precision' en
    // core.activity_catalog (confirmado por consulta directa) - fuera
    // del modo demo, el guardado real falla
    // (playAttemptCore.ts:154-158, "Debe crearla un administrador").
    // Si algun dia se crea esa fila, este recurso pasa a "available" sin
    // tocar este archivo.
    declaredState: "available",
    configParams: [
      { name: "gridSize", type: "número" },
      { name: "durationSeconds", type: "número" },
      { name: "endMode", type: "'repetitions' | 'time' | 'progressive'" },
      { name: "stimulusColor", type: "color" },
    ],
  },
  {
    id: SIMPLE_REACTION_EXERCISE_ID,
    moduleId: "play",
    category: "exercise",
    title: "Solo GO",
    description: "Variante de tiempo de reaccion solo con estimulo Go (sin No-Go).",
    href: "/visual-lab/play/simple-reaction/demo",
    // A proposito null, no "reaction-time": Solo GO reutiliza
    // DELIBERADAMENTE la fila de catalogo de Go/No Go (deuda tecnica ya
    // documentada en playAttemptCore.ts:88-105) - comprobar aqui que
    // exista una fila llamada "simple-reaction" fallaria siempre, pese
    // a que el ejercicio SI funciona y SI guarda correctamente.
    activityCatalogName: null,
    declaredState: "available",
    configParams: [
      { name: "totalTrials", type: "número" },
      { name: "durationSeconds", type: "número" },
      { name: "endMode", type: "'repetitions' | 'time'" },
      { name: "stimulusColor", type: "color" },
    ],
  },
];
