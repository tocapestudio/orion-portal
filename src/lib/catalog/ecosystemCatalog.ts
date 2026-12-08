import { createClient } from "@/lib/supabase/server";
import { buildEcosystemCatalog } from "./ecosystemCatalogCore";
import type { EcosystemModuleSummary } from "./ecosystemTypes";

/**
 * Unico punto de entrada real del catalogo - consulta de solo lectura
 * (SELECT) de core.modalities + core.activity_catalog, y delega toda
 * la logica de combinacion/degradacion de estado a
 * buildEcosystemCatalog (ecosystemCatalogCore.ts, sin Next.js/Supabase,
 * probada con node --test). No escribe nada, no modifica ninguna fila.
 */
export async function getEcosystemCatalog(): Promise<EcosystemModuleSummary[]> {
  const supabase = await createClient();

  const [{ data: modalities, error: modalitiesError }, { data: activities, error: activitiesError }] =
    await Promise.all([
      supabase.from("modalities").select("id, label, requires_device"),
      supabase.from("activity_catalog").select("id, modality_id, name"),
    ]);

  if (modalitiesError) throw modalitiesError;
  if (activitiesError) throw activitiesError;

  return buildEcosystemCatalog(modalities ?? [], activities ?? []);
}
