"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { MATERIAL_IMAGE_BUCKET } from "@/lib/data/physicalMaterials";
import {
  validateMaterialForm,
  validateMaterialImageBytes,
  buildMaterialImagePath,
  type MaterialFormValues,
} from "@/lib/validation/physicalMaterial";

export interface MaterialFormState {
  error: string | null;
  fieldErrors: Record<string, string> | null;
  success: boolean;
}

function readFormValues(formData: FormData): MaterialFormValues {
  return {
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    category: String(formData.get("category") ?? ""),
    manufacturer: String(formData.get("manufacturer") ?? ""),
    model: String(formData.get("model") ?? ""),
    reference: String(formData.get("reference") ?? ""),
    location: String(formData.get("location") ?? ""),
    observations: String(formData.get("observations") ?? ""),
    quantityAvailable: String(formData.get("quantityAvailable") ?? ""),
    quantityLoaned: String(formData.get("quantityLoaned") ?? ""),
    quantityInRepair: String(formData.get("quantityInRepair") ?? ""),
    quantityOutOfService: String(formData.get("quantityOutOfService") ?? ""),
  };
}

function mapMaterialErrorsToFields(errors: { field: string; message: string }[]): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const err of errors) fieldErrors[err.field] = err.message;
  return fieldErrors;
}

/** Intenta borrar un objeto de Storage - best effort, NUNCA bloquea la
 * operación principal (crear/editar/eliminar un material) si falla:
 * un objeto huérfano en un bucket privado, bajo el prefijo del propio
 * propietario, no es un problema de seguridad ni de integridad, solo
 * espacio sin referenciar. */
async function tryDeleteStorageObject(
  supabase: Awaited<ReturnType<typeof createClient>>,
  path: string | null
): Promise<void> {
  if (!path) return;
  await supabase.storage.from(MATERIAL_IMAGE_BUCKET).remove([path]);
}

/** Lee los primeros bytes reales de un File para el sniffing de
 * magic numbers - nunca se confía en file.type (ver
 * validateMaterialImageBytes, physicalMaterial.ts). */
async function readImageHeader(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, 12).arrayBuffer());
}

/**
 * Crea un material físico (core.physical_materials) - CRUD directo
 * bajo RLS (sin RPC), mismo criterio ya usado para
 * core.activity_catalog/core.evaluation_templates: no hay ningún
 * ciclo de vida multi-estado que proteger aquí, a diferencia de
 * core.resources. owner_id siempre auth.uid(), nunca un valor de este
 * formulario. total_quantity NUNCA se envía - es una columna GENERATED
 * en Postgres, enviarla sería rechazado por la base de datos.
 *
 * El id se genera aquí (crypto.randomUUID()) ANTES del insert para
 * poder construir la ruta de Storage de la imagen con el id definitivo
 * en el mismo paso, sin una segunda escritura - mismo criterio que
 * board_id en el Tablón (perfil.ts/boardActions.ts), pero generado en
 * el servidor en vez de en el cliente.
 */
export async function createMaterial(
  _prev: MaterialFormState,
  formData: FormData
): Promise<MaterialFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión no válida.", fieldErrors: null, success: false };

  const result = validateMaterialForm(readFormValues(formData));
  if (!result.valid) {
    return { error: result.errors[0].message, fieldErrors: mapMaterialErrorsToFields(result.errors), success: false };
  }

  const materialId = crypto.randomUUID();
  let imagePath: string | null = null;

  const file = formData.get("image");
  if (file instanceof File && file.size > 0) {
    const imageValidation = validateMaterialImageBytes(file.size, await readImageHeader(file));
    if (!imageValidation.valid) {
      return { error: imageValidation.error, fieldErrors: null, success: false };
    }
    const path = buildMaterialImagePath(user.id, materialId, file.name, Date.now());
    const { error: uploadError } = await supabase.storage
      .from(MATERIAL_IMAGE_BUCKET)
      .upload(path, file, { contentType: imageValidation.mimeType, upsert: false });
    if (uploadError) {
      return { error: `No se pudo subir la imagen: ${uploadError.message}`, fieldErrors: null, success: false };
    }
    imagePath = path;
  }

  const v = result.values;
  const { error } = await supabase.from("physical_materials").insert({
    id: materialId,
    owner_id: user.id,
    name: v.name,
    description: v.description || null,
    category: v.category,
    manufacturer: v.manufacturer || null,
    model: v.model || null,
    reference: v.reference || null,
    location: v.location || null,
    observations: v.observations || null,
    quantity_available: v.quantityAvailable,
    quantity_loaned: v.quantityLoaned,
    quantity_in_repair: v.quantityInRepair,
    quantity_out_of_service: v.quantityOutOfService,
    image_path: imagePath,
  });

  if (error) {
    await tryDeleteStorageObject(supabase, imagePath);
    return { error: `No se pudo crear el material: ${error.message}`, fieldErrors: null, success: false };
  }

  revalidatePath("/biblioteca/mis-materiales");
  return { error: null, fieldErrors: null, success: true };
}

/**
 * Guarda cambios de un material propio ya existente - mismo criterio
 * que createMaterial. Si se sube una imagen nueva, sustituye la
 * anterior (y borra el objeto de Storage viejo, best effort). Si se
 * marca "quitar imagen" sin subir una nueva, se limpia image_path
 * (y se borra el objeto de Storage). RLS ("professional actualiza sus
 * materiales", owner_id = auth.uid()) es el único control de
 * propiedad - no se duplica aquí.
 */
export async function updateMaterial(
  _prev: MaterialFormState,
  formData: FormData
): Promise<MaterialFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Sesión no válida.", fieldErrors: null, success: false };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Material no especificado.", fieldErrors: null, success: false };

  const result = validateMaterialForm(readFormValues(formData));
  if (!result.valid) {
    return { error: result.errors[0].message, fieldErrors: mapMaterialErrorsToFields(result.errors), success: false };
  }

  const { data: existing, error: fetchError } = await supabase
    .from("physical_materials")
    .select("image_path")
    .eq("id", id)
    .maybeSingle();
  if (fetchError) return { error: fetchError.message, fieldErrors: null, success: false };
  if (!existing) return { error: "El material no existe o no es accesible.", fieldErrors: null, success: false };

  let imagePath = existing.image_path;
  const previousImagePath = existing.image_path;
  const removeImage = formData.get("removeImage") === "on";
  const file = formData.get("image");

  if (file instanceof File && file.size > 0) {
    const imageValidation = validateMaterialImageBytes(file.size, await readImageHeader(file));
    if (!imageValidation.valid) {
      return { error: imageValidation.error, fieldErrors: null, success: false };
    }
    const path = buildMaterialImagePath(user.id, id, file.name, Date.now());
    const { error: uploadError } = await supabase.storage
      .from(MATERIAL_IMAGE_BUCKET)
      .upload(path, file, { contentType: imageValidation.mimeType, upsert: false });
    if (uploadError) {
      return { error: `No se pudo subir la imagen: ${uploadError.message}`, fieldErrors: null, success: false };
    }
    imagePath = path;
  } else if (removeImage) {
    imagePath = null;
  }

  const v = result.values;
  const { error } = await supabase
    .from("physical_materials")
    .update({
      name: v.name,
      description: v.description || null,
      category: v.category,
      manufacturer: v.manufacturer || null,
      model: v.model || null,
      reference: v.reference || null,
      location: v.location || null,
      observations: v.observations || null,
      quantity_available: v.quantityAvailable,
      quantity_loaned: v.quantityLoaned,
      quantity_in_repair: v.quantityInRepair,
      quantity_out_of_service: v.quantityOutOfService,
      image_path: imagePath,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { error: `No se pudo guardar: ${error.message}`, fieldErrors: null, success: false };

  if (imagePath !== previousImagePath) {
    await tryDeleteStorageObject(supabase, previousImagePath);
  }

  revalidatePath("/biblioteca/mis-materiales");
  revalidatePath(`/biblioteca/mis-materiales/${id}`);
  return { error: null, fieldErrors: null, success: true };
}

/**
 * Elimina definitivamente un material propio - operación irreversible
 * (no se pidió papelera para esta tabla, a diferencia de
 * core.resources). RLS ya acota a owner_id = auth.uid(); se lee el
 * image_path antes de borrar la fila para poder limpiar el objeto de
 * Storage después (best effort, nunca bloquea el DELETE si falla).
 */
export async function deleteMaterial(id: string): Promise<{ error: string | null }> {
  const supabase = await createClient();
  const { data: existing } = await supabase.from("physical_materials").select("image_path").eq("id", id).maybeSingle();

  const { error } = await supabase.from("physical_materials").delete().eq("id", id);
  if (error) return { error: error.message };

  if (existing?.image_path) await tryDeleteStorageObject(supabase, existing.image_path);

  revalidatePath("/biblioteca/mis-materiales");
  return { error: null };
}
