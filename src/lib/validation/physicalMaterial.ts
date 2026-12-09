/**
 * Validacion pura de "Mis materiales" (core.physical_materials) - sin
 * dependencias de Next.js ni Supabase, testeable con node --test.
 *
 * A diferencia de resourceContent.ts/sessionContent.ts, esto NO es
 * contenido JSON versionado - core.physical_materials es una tabla
 * relacional normal (columnas tipadas, sin content jsonb ni
 * resource_versions), igual que core.activity_catalog/
 * core.evaluation_templates. Por eso no hay SCHEMA_VERSION ni
 * migrate*: solo validacion de forma de un formulario plano.
 *
 * total_quantity NUNCA aparece aqui - es una columna GENERATED en
 * Postgres (ver migracion 20261110090000), estructuralmente imposible
 * de enviar como parametro de escritura.
 */

import { sniffImageMimeType } from "./athletePhoto.ts";

export const MATERIAL_CATEGORY_VALUES = [
  "vergencias",
  "oculomotricidad",
  "acomodacion",
  "motricidad_coordinacion",
  "estereopsis",
  "percepcion_visual",
  "otros",
] as const;
export type MaterialCategory = (typeof MATERIAL_CATEGORY_VALUES)[number];

export function isValidMaterialCategory(value: unknown): value is MaterialCategory {
  return typeof value === "string" && MATERIAL_CATEGORY_VALUES.includes(value as MaterialCategory);
}

export const MATERIAL_CATEGORY_LABELS: Record<MaterialCategory, string> = {
  vergencias: "Vergencias",
  oculomotricidad: "Oculomotricidad",
  acomodacion: "Acomodación",
  motricidad_coordinacion: "Motricidad y coordinación",
  estereopsis: "Estereopsis",
  percepcion_visual: "Percepción visual",
  otros: "Otros",
};

/** Las 4 cantidades por estado - NUNCA el total (ese lo calcula
 * Postgres). Mismos 4 nombres que las columnas de la tabla. */
export const MATERIAL_QUANTITY_STATUS_VALUES = [
  "quantityAvailable",
  "quantityLoaned",
  "quantityInRepair",
  "quantityOutOfService",
] as const;
export type MaterialQuantityStatus = (typeof MATERIAL_QUANTITY_STATUS_VALUES)[number];

export const MATERIAL_QUANTITY_STATUS_LABELS: Record<MaterialQuantityStatus, string> = {
  quantityAvailable: "Disponible",
  quantityLoaned: "Prestado",
  quantityInRepair: "En reparación",
  quantityOutOfService: "Fuera de servicio",
};

export interface MaterialFormValues {
  name: string;
  description: string;
  category: string;
  manufacturer: string;
  model: string;
  reference: string;
  location: string;
  observations: string;
  /** Strings tal cual llegan de un <input type="number">/FormData -
   * se parsean y validan aquí, nunca antes. */
  quantityAvailable: string;
  quantityLoaned: string;
  quantityInRepair: string;
  quantityOutOfService: string;
}

export interface MaterialValidationError {
  field: string;
  message: string;
}

export interface MaterialValues {
  name: string;
  description: string;
  category: MaterialCategory;
  manufacturer: string;
  model: string;
  reference: string;
  location: string;
  observations: string;
  quantityAvailable: number;
  quantityLoaned: number;
  quantityInRepair: number;
  quantityOutOfService: number;
}

export type MaterialValidationResult =
  | { valid: true; values: MaterialValues }
  | { valid: false; errors: MaterialValidationError[] };

function isNonEmptyTrimmedString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/** Entero >= 0 a partir de un string de formulario - "" se trata como
 * 0 (campo de cantidad vacío = ninguna unidad en ese estado, nunca un
 * error de validación). */
function parseQuantity(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return 0;
  if (!/^\d+$/.test(trimmed)) return null;
  return Number(trimmed);
}

/**
 * Validación completa de un material físico. Acumula todos los
 * errores encontrados (no se detiene en el primero), mismo criterio
 * que validateFichaContent/validateSessionContent.
 */
export function validateMaterialForm(raw: MaterialFormValues): MaterialValidationResult {
  const errors: MaterialValidationError[] = [];

  if (!isNonEmptyTrimmedString(raw.name)) {
    errors.push({ field: "name", message: "El nombre no puede estar vacío." });
  }
  if (!isValidMaterialCategory(raw.category)) {
    errors.push({ field: "category", message: "Selecciona una categoría válida." });
  }

  const quantityAvailable = parseQuantity(raw.quantityAvailable);
  const quantityLoaned = parseQuantity(raw.quantityLoaned);
  const quantityInRepair = parseQuantity(raw.quantityInRepair);
  const quantityOutOfService = parseQuantity(raw.quantityOutOfService);

  if (quantityAvailable === null) errors.push({ field: "quantityAvailable", message: "Debe ser un número entero mayor o igual que 0." });
  if (quantityLoaned === null) errors.push({ field: "quantityLoaned", message: "Debe ser un número entero mayor o igual que 0." });
  if (quantityInRepair === null) errors.push({ field: "quantityInRepair", message: "Debe ser un número entero mayor o igual que 0." });
  if (quantityOutOfService === null) errors.push({ field: "quantityOutOfService", message: "Debe ser un número entero mayor o igual que 0." });

  if (errors.length > 0) return { valid: false, errors };

  return {
    valid: true,
    values: {
      name: raw.name.trim(),
      description: raw.description.trim(),
      category: raw.category as MaterialCategory,
      manufacturer: raw.manufacturer.trim(),
      model: raw.model.trim(),
      reference: raw.reference.trim(),
      location: raw.location.trim(),
      observations: raw.observations.trim(),
      quantityAvailable: quantityAvailable as number,
      quantityLoaned: quantityLoaned as number,
      quantityInRepair: quantityInRepair as number,
      quantityOutOfService: quantityOutOfService as number,
    },
  };
}

/** Un material "fuera de servicio" NUNCA se considera disponible para
 * usarlo en una sesión - pedido explícitamente. La cifra correcta a
 * consultar siempre es quantityAvailable, nunca total_quantity (que
 * mezcla los 4 estados) ni "total_quantity menos out_of_service" (que
 * seguiría contando prestado/en reparación como si estuvieran
 * disponibles). Función mínima para dejar esta regla explícita y
 * testeada, aunque hoy nada la consuma todavía (ningún flujo de
 * sesión/ejecución enlaza con materiales en esta fase). */
export function isMaterialAvailableForUse(quantityAvailable: number): boolean {
  return quantityAvailable > 0;
}

/** Nombre de archivo saneado para la ruta de Storage - mismo criterio
 * que uploadBoardMedia (perfil.ts): solo [a-zA-Z0-9._-], con un valor
 * de respaldo si queda vacío tras sanear. */
export function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, "_") || "imagen";
}

/** Ruta de Storage para la imagen de un material - SIEMPRE prefijada
 * por ownerId (lo único que comprueba la policy de storage.objects,
 * ver 20261113090000). `timestamp` se recibe como parámetro (en vez de
 * leer Date.now() aquí) para que esta función sea pura y testeable. */
export function buildMaterialImagePath(
  ownerId: string,
  materialId: string,
  fileName: string,
  timestamp: number
): string {
  return `${ownerId}/${materialId}/${timestamp}-${sanitizeFileName(fileName)}`;
}

/** Mismo límite que ATHLETE_PHOTO_MAX_BYTES (athletePhoto.ts) - sin
 * importarla de ahí para no acoplar dos límites conceptualmente
 * independientes aunque hoy compartan el mismo valor. */
export const MATERIAL_IMAGE_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export type MaterialImageValidationResult =
  | { valid: true; mimeType: string }
  | { valid: false; error: string };

/**
 * Valida tamaño y tipo MIME real (magic numbers) de una imagen de
 * material antes de subirla - puro y testeable, nunca confía en
 * `file.type` (lo declara el navegador, trivialmente falseable).
 * Reutiliza sniffImageMimeType (athletePhoto.ts) en vez de duplicar el
 * sniffing - por eso solo admite JPEG/PNG/WebP (lo único que esa
 * función reconoce), no GIF. `size`/`header` se pasan ya leídos por el
 * llamador (Server Action) para que esta función no dependa de la API
 * File/Blob del runtime.
 */
export function validateMaterialImageBytes(size: number, header: Uint8Array): MaterialImageValidationResult {
  if (size > MATERIAL_IMAGE_MAX_BYTES) {
    return { valid: false, error: "La imagen no puede superar los 5 MB." };
  }
  const mimeType = sniffImageMimeType(header);
  if (!mimeType) {
    return { valid: false, error: "Formato no admitido. Usa JPEG, PNG o WebP." };
  }
  return { valid: true, mimeType };
}
