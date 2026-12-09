/**
 * Validacion pura de los recursos de Biblioteca
 * (core.resources + core.resource_versions) - sin dependencias de
 * Next.js ni Supabase, testeable con node --test. Mismo patron que
 * optotiposConfig.ts: tipos literales + SCHEMA_VERSION + migrate* +
 * isValid* + resolve* (migrate+validate compuesto).
 *
 * core.resources.resource_type/status son `text + check` en la base de
 * datos (no `enum` de Postgres), por lo que `supabase gen types` los
 * tipa como `string` plano en database.types.ts - las uniones literales
 * de abajo son la pieza que cierra ese hueco en la capa de aplicacion.
 */

/* ------------------------------------------------------------------ */
/* resource_type / status (core.resources)                             */
/* ------------------------------------------------------------------ */

export const RESOURCE_TYPE_VALUES = ["ficha", "session", "physical_material"] as const;
export type ResourceType = (typeof RESOURCE_TYPE_VALUES)[number];

export function isValidResourceType(value: unknown): value is ResourceType {
  return typeof value === "string" && RESOURCE_TYPE_VALUES.includes(value as ResourceType);
}

/** Etiquetas visibles de resource_type - usadas por Recursos ORION para
 * mostrar el tipo sin inventar ninguna taxonomía nueva (son los 3 únicos
 * valores reales de la columna). */
export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  ficha: "Ficha",
  session: "Sesión",
  physical_material: "Material físico",
};

export const RESOURCE_STATUS_VALUES = ["draft", "ready", "archived"] as const;
export type ResourceStatus = (typeof RESOURCE_STATUS_VALUES)[number];

export function isValidResourceStatus(value: unknown): value is ResourceStatus {
  return typeof value === "string" && RESOURCE_STATUS_VALUES.includes(value as ResourceStatus);
}

/** Estados en los que el contenido de un recurso puede editarse (nueva
 * versión) - coincide exactamente con lo que core.create_resource_version
 * acepta en el servidor. Esta función es solo la gate de la interfaz
 * (para decidir si mostrar "Editar"), nunca el control de seguridad
 * real - eso lo sigue haciendo la RPC vía RLS. */
export function isEditableResourceStatus(status: ResourceStatus): boolean {
  return status === "draft" || status === "ready";
}

/* ------------------------------------------------------------------ */
/* Contenido de una ficha (core.resource_versions.content)             */
/* ------------------------------------------------------------------ */

export const FICHA_CONTENT_SCHEMA_VERSION = 1;

export interface FichaContent {
  schemaVersion: typeof FICHA_CONTENT_SCHEMA_VERSION;
  title: string;
  objective: string;
  /** Decision de esta primera version del modelo: material es OPCIONAL
   * (no todo ejercicio requiere material fisico) - "" si no se indica,
   * nunca ausente del objeto ya validado. */
  material: string;
  instructions: string;
  /** Al menos un paso, cada paso texto no vacio tras trim(). */
  steps: string[];
}

function isNonEmptyTrimmedString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isValidMaterialField(value: unknown): value is string {
  return value === undefined || typeof value === "string";
}

function isValidStepsField(value: unknown): value is string[] {
  if (!Array.isArray(value) || value.length === 0) return false;
  return value.every((step) => isNonEmptyTrimmedString(step));
}

/** Sin version anterior que migrar todavia (esta ES la v1) - mismo
 * criterio y mismo punto de extension documentado que
 * migrateOptotiposCardConfig/migrateHartCardConfig. */
export function migrateFichaContent(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  const v = value as Record<string, unknown>;
  if (v.schemaVersion === FICHA_CONTENT_SCHEMA_VERSION) return value;
  // Punto de extension: aqui irian las transformaciones incrementales de
  // una v0 (inexistente hoy) u otra version anterior hacia
  // FICHA_CONTENT_SCHEMA_VERSION.
  return value;
}

export interface FichaValidationError {
  /** Etapa en la que falla la validacion, para que la interfaz pueda
   * distinguir "esto ni es JSON"/"version de esquema no soportada" de
   * "le faltan campos obligatorios". */
  stage: "json" | "schemaVersion" | "shape";
  message: string;
}

export type FichaValidationResult =
  | { valid: true; content: FichaContent }
  | { valid: false; errors: FichaValidationError[] };

/**
 * Validacion completa de un contenido de ficha, en tres etapas
 * diferenciadas (JSON estructural -> version de esquema -> forma del
 * esquema de ficha). Pensada para usarse TANTO antes de guardar
 * (validar lo que el formulario produjo) COMO despues de recuperar
 * (validar lo que devolvio la base de datos) - mismo contrato en
 * ambas direcciones, nunca se asume que lo ya guardado es valido.
 *
 * Acepta un string JSON sin parsear (p.ej. un payload bruto) o un
 * valor ya parseado (p.ej. lo que devuelve Supabase, que entrega
 * `jsonb` ya como objeto JS).
 */
export function validateFichaContent(raw: unknown): FichaValidationResult {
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

  const migrated = migrateFichaContent(parsed);
  const v = migrated as Record<string, unknown>;

  if (v.schemaVersion !== FICHA_CONTENT_SCHEMA_VERSION) {
    return {
      valid: false,
      errors: [
        {
          stage: "schemaVersion",
          message: `Versión de esquema no soportada: se esperaba ${FICHA_CONTENT_SCHEMA_VERSION}, se recibió ${JSON.stringify(v.schemaVersion)}.`,
        },
      ],
    };
  }

  const errors: FichaValidationError[] = [];
  if (!isNonEmptyTrimmedString(v.title)) {
    errors.push({ stage: "shape", message: "El título no puede estar vacío." });
  }
  if (!isNonEmptyTrimmedString(v.objective)) {
    errors.push({ stage: "shape", message: "El objetivo no puede estar vacío." });
  }
  if (!isValidMaterialField(v.material)) {
    errors.push({ stage: "shape", message: "El material debe ser texto (puede estar vacío o ausente)." });
  }
  if (!isNonEmptyTrimmedString(v.instructions)) {
    errors.push({ stage: "shape", message: "Las instrucciones no pueden estar vacías." });
  }
  if (!isValidStepsField(v.steps)) {
    errors.push({ stage: "shape", message: "Los pasos deben ser una lista con al menos un paso no vacío." });
  }

  if (errors.length > 0) return { valid: false, errors };

  return {
    valid: true,
    content: {
      schemaVersion: FICHA_CONTENT_SCHEMA_VERSION,
      title: (v.title as string).trim(),
      objective: (v.objective as string).trim(),
      material: typeof v.material === "string" ? v.material.trim() : "",
      instructions: (v.instructions as string).trim(),
      steps: (v.steps as string[]).map((step) => step.trim()),
    },
  };
}

export function isValidFichaContent(value: unknown): value is FichaContent {
  return validateFichaContent(value).valid;
}

/** Compone migrate (vía validateFichaContent) + validate - mismo patron
 * que resolveOptotiposCardConfig. */
export function resolveFichaContent(raw: unknown): FichaContent | null {
  const result = validateFichaContent(raw);
  return result.valid ? result.content : null;
}
