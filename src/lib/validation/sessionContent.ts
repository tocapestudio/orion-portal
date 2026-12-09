/**
 * Validacion pura de "Mis sesiones" (core.resources con
 * resource_type='session' + core.resource_versions) - sin dependencias
 * de Next.js ni Supabase, testeable con node --test. Mismo patron que
 * resourceContent.ts (FichaContent): SCHEMA_VERSION + migrate* +
 * validate* en etapas (json -> schemaVersion -> shape) + resolve*.
 *
 * Una sesion es una RUTINA REUTILIZABLE diseñada por el profesional
 * (NO una ejecucion real ni un historial - eso sigue viviendo en
 * core.sessions/session_activities/results, sin relacion con este
 * modulo). El campo `title` se mantiene como nombre de clave (en vez de
 * `name`) a proposito: es el mismo campo que
 * core.create_resource_with_version/create_resource_version leen de
 * `content->>'title'` para resources.title - usar una clave distinta
 * aqui obligaria a una RPC paralela solo para leer otro nombre de
 * campo, sin ninguna ganancia real. La interfaz puede seguir
 * etiquetandolo "Nombre de la sesión".
 */

/* ------------------------------------------------------------------ */
/* Programa (opcional)                                                 */
/* ------------------------------------------------------------------ */

export const SESSION_PROGRAM_VALUES = ["PRISMA", "AVANZA", "KERATOS"] as const;
export type SessionProgram = (typeof SESSION_PROGRAM_VALUES)[number];

export function isValidSessionProgram(value: unknown): value is SessionProgram {
  return typeof value === "string" && SESSION_PROGRAM_VALUES.includes(value as SessionProgram);
}

/* ------------------------------------------------------------------ */
/* Elementos de un bloque                                              */
/* ------------------------------------------------------------------ */

export const SESSION_ELEMENT_TYPE_VALUES = [
  "digital_exercise",
  "evaluation",
  "resource_reference",
  "physical_material",
] as const;
export type SessionElementType = (typeof SESSION_ELEMENT_TYPE_VALUES)[number];

export function isValidSessionElementType(value: unknown): value is SessionElementType {
  return typeof value === "string" && SESSION_ELEMENT_TYPE_VALUES.includes(value as SessionElementType);
}

/**
 * Configuracion generica por elemento - SOLO los campos aplicables a
 * cualquier tipo de elemento (duracion/repeticiones/series). A
 * proposito NO hay parametros especificos de un ejercicio concreto
 * (p.ej. "umbral en ms" de un ejercicio de reaccion): esos quedan
 * siempre en `note` (texto libre del profesional para ESTA sesion, no
 * del recurso global) - exactamente el ejemplo dado ("Empezar con
 * 800 ms. Si supera el 90%, reducir a 600 ms."), en vez de inventar un
 * formulario con campos ficticios que la mayoria de elementos no
 * soportarian.
 */
export interface SessionElementConfig {
  durationSeconds: number | null;
  reps: number | null;
  series: number | null;
}

interface BaseSessionElement {
  /** Identificador estable en el cliente (crypto.randomUUID()) - solo
   * para reordenar/editar en el constructor, nunca se interpreta en el
   * servidor ni se usa como clave de ningun otro recurso. */
  id: string;
  config: SessionElementConfig;
  /** Nota del profesional para ESTA sesion - vive en el contenido de la
   * sesion, nunca en el recurso referenciado (un mismo ejercicio puede
   * tener notas distintas en sesiones distintas). */
  note: string;
}

/** Referencia estable a core.activity_catalog (ORION Play/React/Tools
 * o una actividad manual) - nunca se copia su contenido, solo su id. */
export interface DigitalExerciseElement extends BaseSessionElement {
  type: "digital_exercise";
  activityCatalogId: string;
}

/** Referencia estable a core.evaluation_templates. */
export interface EvaluationElement extends BaseSessionElement {
  type: "evaluation";
  evaluationTemplateId: string;
}

/** Referencia estable a una ficha propia u oficial
 * (core.resources, resource_type='ficha') - nunca se duplica su
 * contenido, la sesion solo guarda el id. */
export interface ResourceReferenceElement extends BaseSessionElement {
  type: "resource_reference";
  resourceId: string;
}

/**
 * Material fisico (Brock Cord, conos, Vector Ball, Hecostix...). Hoy no
 * existe ningun catalogo de materiales - `name` es texto libre
 * obligatorio. `materialCatalogId` queda preparado (siempre null por
 * ahora) para enlazar en una fase futura con "Mis materiales" sin
 * rehacer esta estructura - decision explicita pedida por el usuario.
 */
export interface PhysicalMaterialElement extends BaseSessionElement {
  type: "physical_material";
  name: string;
  materialCatalogId: string | null;
}

export type SessionElement =
  | DigitalExerciseElement
  | EvaluationElement
  | ResourceReferenceElement
  | PhysicalMaterialElement;

/* ------------------------------------------------------------------ */
/* Bloques                                                              */
/* ------------------------------------------------------------------ */

export interface SessionBlock {
  id: string;
  name: string;
  elements: SessionElement[];
}

/* ------------------------------------------------------------------ */
/* Contenido completo de una sesion (core.resource_versions.content)   */
/* ------------------------------------------------------------------ */

export const SESSION_CONTENT_SCHEMA_VERSION = 1;

export interface SessionContent {
  schemaVersion: typeof SESSION_CONTENT_SCHEMA_VERSION;
  title: string;
  description: string;
  program: SessionProgram | null;
  estimatedDurationMinutes: number | null;
  observations: string;
  blocks: SessionBlock[];
}

function isNonEmptyTrimmedString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isOptionalTextField(value: unknown): value is string | undefined {
  return value === undefined || typeof value === "string";
}

function isValidProgramField(value: unknown): value is SessionProgram | null | undefined {
  return value === undefined || value === null || isValidSessionProgram(value);
}

function isValidPositiveNumberField(value: unknown): value is number | null | undefined {
  return value === undefined || value === null || (typeof value === "number" && Number.isFinite(value) && value > 0);
}

function isValidConfigField(value: unknown): value is Partial<SessionElementConfig> | undefined {
  if (value === undefined) return true;
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  return (
    isValidPositiveNumberField(v.durationSeconds) &&
    isValidPositiveNumberField(v.reps) &&
    isValidPositiveNumberField(v.series)
  );
}

function normalizeConfig(value: unknown): SessionElementConfig {
  const v = (value ?? {}) as Partial<SessionElementConfig>;
  return {
    durationSeconds: typeof v.durationSeconds === "number" ? v.durationSeconds : null,
    reps: typeof v.reps === "number" ? v.reps : null,
    series: typeof v.series === "number" ? v.series : null,
  };
}

/** Sin version anterior que migrar todavia (esta ES la v1) - mismo
 * punto de extension documentado que migrateFichaContent. */
export function migrateSessionContent(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  const v = value as Record<string, unknown>;
  if (v.schemaVersion === SESSION_CONTENT_SCHEMA_VERSION) return value;
  return value;
}

export interface SessionValidationError {
  stage: "json" | "schemaVersion" | "shape";
  message: string;
}

export type SessionValidationResult =
  | { valid: true; content: SessionContent }
  | { valid: false; errors: SessionValidationError[] };

function validateElement(raw: unknown, path: string, errors: SessionValidationError[]): SessionElement | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    errors.push({ stage: "shape", message: `${path}: el elemento debe ser un objeto.` });
    return null;
  }
  const v = raw as Record<string, unknown>;

  if (!isValidSessionElementType(v.type)) {
    errors.push({ stage: "shape", message: `${path}: tipo de elemento no válido.` });
    return null;
  }
  if (!isValidConfigField(v.config)) {
    errors.push({ stage: "shape", message: `${path}: la configuración (duración/repeticiones/series) no es válida.` });
    return null;
  }
  if (!isOptionalTextField(v.note)) {
    errors.push({ stage: "shape", message: `${path}: la nota debe ser texto.` });
    return null;
  }

  const base = { id: isNonEmptyTrimmedString(v.id) ? v.id : "", config: normalizeConfig(v.config), note: typeof v.note === "string" ? v.note.trim() : "" };
  if (!isNonEmptyTrimmedString(v.id)) {
    errors.push({ stage: "shape", message: `${path}: el elemento no tiene un id válido.` });
    return null;
  }

  switch (v.type) {
    case "digital_exercise":
      if (!isNonEmptyTrimmedString(v.activityCatalogId)) {
        errors.push({ stage: "shape", message: `${path}: falta el ejercicio referenciado.` });
        return null;
      }
      return { ...base, type: "digital_exercise", activityCatalogId: v.activityCatalogId };
    case "evaluation":
      if (!isNonEmptyTrimmedString(v.evaluationTemplateId)) {
        errors.push({ stage: "shape", message: `${path}: falta la evaluación referenciada.` });
        return null;
      }
      return { ...base, type: "evaluation", evaluationTemplateId: v.evaluationTemplateId };
    case "resource_reference":
      if (!isNonEmptyTrimmedString(v.resourceId)) {
        errors.push({ stage: "shape", message: `${path}: falta la ficha referenciada.` });
        return null;
      }
      return { ...base, type: "resource_reference", resourceId: v.resourceId };
    case "physical_material":
      if (!isNonEmptyTrimmedString(v.name)) {
        errors.push({ stage: "shape", message: `${path}: el material físico necesita un nombre.` });
        return null;
      }
      if (v.materialCatalogId !== null && v.materialCatalogId !== undefined && typeof v.materialCatalogId !== "string") {
        errors.push({ stage: "shape", message: `${path}: la referencia de material no es válida.` });
        return null;
      }
      return {
        ...base,
        type: "physical_material",
        name: v.name.trim(),
        materialCatalogId: typeof v.materialCatalogId === "string" ? v.materialCatalogId : null,
      };
  }
}

function validateBlock(raw: unknown, index: number, errors: SessionValidationError[]): SessionBlock | null {
  const path = `Bloque ${index + 1}`;
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    errors.push({ stage: "shape", message: `${path}: debe ser un objeto.` });
    return null;
  }
  const v = raw as Record<string, unknown>;

  if (!isNonEmptyTrimmedString(v.id)) {
    errors.push({ stage: "shape", message: `${path}: no tiene un id válido.` });
    return null;
  }
  if (!isNonEmptyTrimmedString(v.name)) {
    errors.push({ stage: "shape", message: `${path}: el nombre del bloque no puede estar vacío.` });
    return null;
  }
  if (!Array.isArray(v.elements)) {
    errors.push({ stage: "shape", message: `${path}: los elementos deben ser una lista.` });
    return null;
  }

  const elements: SessionElement[] = [];
  let hadError = false;
  v.elements.forEach((el, elIndex) => {
    const parsed = validateElement(el, `${path} · elemento ${elIndex + 1}`, errors);
    if (parsed) elements.push(parsed);
    else hadError = true;
  });
  if (hadError) return null;

  return { id: v.id, name: v.name.trim(), elements };
}

/**
 * Validacion completa de un contenido de sesion, en tres etapas (JSON
 * estructural -> version de esquema -> forma) - mismo contrato que
 * validateFichaContent: usable tanto antes de guardar como al recuperar
 * de la base de datos. `blocks` puede estar vacío (una sesión en
 * borrador puede no tener bloques todavía) - no se exige contenido
 * mínimo aquí, igual que mark_resource_ready es quien decide qué hace
 * falta para marcar "lista".
 */
export function validateSessionContent(raw: unknown): SessionValidationResult {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { valid: false, errors: [{ stage: "json", message: "El contenido no es JSON válido." }] };
    }
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { valid: false, errors: [{ stage: "json", message: "El contenido debe ser un objeto JSON." }] };
  }

  const migrated = migrateSessionContent(parsed);
  const v = migrated as Record<string, unknown>;

  if (v.schemaVersion !== SESSION_CONTENT_SCHEMA_VERSION) {
    return {
      valid: false,
      errors: [
        {
          stage: "schemaVersion",
          message: `Versión de esquema no soportada: se esperaba ${SESSION_CONTENT_SCHEMA_VERSION}, se recibió ${JSON.stringify(v.schemaVersion)}.`,
        },
      ],
    };
  }

  const errors: SessionValidationError[] = [];
  if (!isNonEmptyTrimmedString(v.title)) {
    errors.push({ stage: "shape", message: "El nombre de la sesión no puede estar vacío." });
  }
  if (!isOptionalTextField(v.description)) {
    errors.push({ stage: "shape", message: "La descripción debe ser texto." });
  }
  if (!isValidProgramField(v.program)) {
    errors.push({ stage: "shape", message: "El programa debe ser PRISMA, AVANZA o KERATOS (o estar vacío)." });
  }
  if (!isValidPositiveNumberField(v.estimatedDurationMinutes)) {
    errors.push({ stage: "shape", message: "La duración estimada debe ser un número de minutos mayor que cero." });
  }
  if (!isOptionalTextField(v.observations)) {
    errors.push({ stage: "shape", message: "Las observaciones deben ser texto." });
  }
  if (!Array.isArray(v.blocks)) {
    errors.push({ stage: "shape", message: "Los bloques deben ser una lista." });
  }

  if (errors.length > 0) return { valid: false, errors };

  const blocks: SessionBlock[] = [];
  (v.blocks as unknown[]).forEach((b, index) => {
    const parsed2 = validateBlock(b, index, errors);
    if (parsed2) blocks.push(parsed2);
  });

  if (errors.length > 0) return { valid: false, errors };

  return {
    valid: true,
    content: {
      schemaVersion: SESSION_CONTENT_SCHEMA_VERSION,
      title: (v.title as string).trim(),
      description: typeof v.description === "string" ? v.description.trim() : "",
      program: isValidSessionProgram(v.program) ? v.program : null,
      estimatedDurationMinutes: typeof v.estimatedDurationMinutes === "number" ? v.estimatedDurationMinutes : null,
      observations: typeof v.observations === "string" ? v.observations.trim() : "",
      blocks,
    },
  };
}

export function isValidSessionContent(value: unknown): value is SessionContent {
  return validateSessionContent(value).valid;
}

/** Compone migrate (vía validateSessionContent) + validate - mismo
 * patrón que resolveFichaContent. */
export function resolveSessionContent(raw: unknown): SessionContent | null {
  const result = validateSessionContent(raw);
  return result.valid ? result.content : null;
}
