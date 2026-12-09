import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

export type PhysicalMaterialRow = Database["core"]["Tables"]["physical_materials"]["Row"];

/** Bucket privado creado en la migración 20261113090000 - sin URLs
 * públicas, siempre se accede vía signed URL (ver abajo), mismo
 * criterio que BOARD_MEDIA_BUCKET en perfil.ts. */
export const MATERIAL_IMAGE_BUCKET = "physical-materials";
const SIGNED_URL_TTL_SECONDS = 60 * 60;

/** Inventario físico propio del profesional autenticado - RLS
 * ("professional lee sus materiales", owner_id = auth.uid()) ya
 * acota a los propios; no existe variante oficial para esta tabla. */
export async function getMyMaterials(): Promise<PhysicalMaterialRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("physical_materials").select("*").order("name", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getMaterialById(id: string): Promise<PhysicalMaterialRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("physical_materials").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ?? null;
}

/**
 * Genera URLs firmadas para un lote de `image_path` - mismo patrón que
 * getAthleteBoard() en perfil.ts (createSignedUrls por lote, TTL de 1
 * hora, nunca se persiste). Devuelve un Map path->URL; los paths sin
 * URL firmada (error puntual de Storage) simplemente no aparecen en el
 * mapa, nunca se lanza una excepción por eso - una imagen rota no debe
 * romper el listado completo.
 */
export async function getSignedMaterialImageUrls(paths: string[]): Promise<Map<string, string>> {
  const signedUrlByPath = new Map<string, string>();
  if (paths.length === 0) return signedUrlByPath;

  const supabase = await createClient();
  const { data } = await supabase.storage.from(MATERIAL_IMAGE_BUCKET).createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
  for (const s of data ?? []) {
    if (s.signedUrl && s.path) signedUrlByPath.set(s.path, s.signedUrl);
  }
  return signedUrlByPath;
}
