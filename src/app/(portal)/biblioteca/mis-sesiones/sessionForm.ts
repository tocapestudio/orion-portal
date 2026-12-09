/**
 * Logica pura del constructor de sesiones (datos generales + bloques +
 * elementos) - SIN import de Next.js/Supabase (solo de
 * sessionContent.ts, por ruta RELATIVA con extension .ts explicita para
 * poder importarse con el test runner nativo de Node - mismo motivo
 * documentado en fichaForm.ts/athleteOwnership.ts).
 *
 * A diferencia de fichaForm.ts (formulario plano), aquí el estado del
 * constructor es un árbol (bloques -> elementos) que se edita con
 * funciones puras inmutables (nunca mutan el array/objeto recibido) -
 * mismo criterio que addEmptyStep/removeStepAt/updateStepAt, aplicado a
 * una estructura más profunda. `id` de bloques/elementos se genera con
 * crypto.randomUUID() (disponible en Node >=14.17 y en cualquier
 * navegador moderno, sin dependencia nueva) y es puramente de UI - para
 * reordenar/editar en el cliente, nunca se interpreta en el servidor.
 */

import {
  SESSION_CONTENT_SCHEMA_VERSION,
  type SessionElement,
  type SessionElementType,
  type SessionProgram,
  type SessionValidationError,
} from "../../../../lib/validation/sessionContent.ts";

export interface SessionBlockDraft {
  id: string;
  name: string;
  elements: SessionElement[];
}

export interface SessionFormValues {
  title: string;
  description: string;
  program: SessionProgram | "" | null;
  estimatedDurationMinutes: number | null;
  observations: string;
  blocks: SessionBlockDraft[];
}

/** Da forma al contenido a validar/guardar a partir de los valores del
 * constructor - fija schemaVersion, NO valida nada (eso es
 * responsabilidad exclusiva de validateSessionContent, que no se
 * duplica aquí). */
export function buildSessionContentPayload(values: SessionFormValues): unknown {
  return {
    schemaVersion: SESSION_CONTENT_SCHEMA_VERSION,
    title: values.title,
    description: values.description,
    program: values.program || null,
    estimatedDurationMinutes: values.estimatedDurationMinutes,
    observations: values.observations,
    blocks: values.blocks.map((b) => ({ id: b.id, name: b.name, elements: b.elements })),
  };
}

/** Traduce los errores de los campos generales (título/descripción/
 * programa/duración/observaciones) a un mapa por campo - los errores de
 * bloques/elementos (anidados, de cardinalidad variable) NO se mapean a
 * un input concreto, se muestran como lista aparte junto al bloque o
 * elemento que los originó (ver mensajes "Bloque N · elemento M" que ya
 * produce validateSessionContent). */
export function mapSessionErrorsToFields(errors: SessionValidationError[]): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const err of errors) {
    if (err.stage !== "shape") continue;
    if (err.message.includes("nombre de la sesión")) fieldErrors.title = err.message;
    else if (err.message.includes("descripción")) fieldErrors.description = err.message;
    else if (err.message.includes("programa")) fieldErrors.program = err.message;
    else if (err.message.includes("duración estimada")) fieldErrors.estimatedDurationMinutes = err.message;
    else if (err.message.includes("observaciones")) fieldErrors.observations = err.message;
  }
  return fieldErrors;
}

function generateId(): string {
  return crypto.randomUUID();
}

export function createEmptyBlock(name = ""): SessionBlockDraft {
  return { id: generateId(), name, elements: [] };
}

export function addBlock(blocks: SessionBlockDraft[]): SessionBlockDraft[] {
  return [...blocks, createEmptyBlock()];
}

export function removeBlockAt(blocks: SessionBlockDraft[], index: number): SessionBlockDraft[] {
  return blocks.filter((_, i) => i !== index);
}

export function updateBlockName(blocks: SessionBlockDraft[], index: number, name: string): SessionBlockDraft[] {
  return blocks.map((b, i) => (i === index ? { ...b, name } : b));
}

function moveItem<T>(items: T[], index: number, direction: "up" | "down"): T[] {
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= items.length) return items;
  const copy = [...items];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}

export function moveBlock(blocks: SessionBlockDraft[], index: number, direction: "up" | "down"): SessionBlockDraft[] {
  return moveItem(blocks, index, direction);
}

function createEmptyElement(type: SessionElementType): SessionElement {
  const base = { id: generateId(), config: { durationSeconds: null, reps: null, series: null }, note: "" };
  switch (type) {
    case "digital_exercise":
      return { ...base, type: "digital_exercise", activityCatalogId: "" };
    case "evaluation":
      return { ...base, type: "evaluation", evaluationTemplateId: "" };
    case "resource_reference":
      return { ...base, type: "resource_reference", resourceId: "" };
    case "physical_material":
      return { ...base, type: "physical_material", name: "", materialCatalogId: null };
  }
}

export function addElement(
  blocks: SessionBlockDraft[],
  blockIndex: number,
  type: SessionElementType
): SessionBlockDraft[] {
  return blocks.map((b, i) =>
    i === blockIndex ? { ...b, elements: [...b.elements, createEmptyElement(type)] } : b
  );
}

export function removeElementAt(
  blocks: SessionBlockDraft[],
  blockIndex: number,
  elementIndex: number
): SessionBlockDraft[] {
  return blocks.map((b, i) =>
    i === blockIndex ? { ...b, elements: b.elements.filter((_, ei) => ei !== elementIndex) } : b
  );
}

export function updateElementAt(
  blocks: SessionBlockDraft[],
  blockIndex: number,
  elementIndex: number,
  patch: Partial<SessionElement>
): SessionBlockDraft[] {
  return blocks.map((b, i) =>
    i === blockIndex
      ? {
          ...b,
          elements: b.elements.map((el, ei) =>
            ei === elementIndex ? ({ ...el, ...patch } as SessionElement) : el
          ),
        }
      : b
  );
}

export function moveElement(
  blocks: SessionBlockDraft[],
  blockIndex: number,
  elementIndex: number,
  direction: "up" | "down"
): SessionBlockDraft[] {
  return blocks.map((b, i) => (i === blockIndex ? { ...b, elements: moveItem(b.elements, elementIndex, direction) } : b));
}
