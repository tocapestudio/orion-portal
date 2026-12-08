/**
 * Logica pura de busqueda/filtro/ordenacion de Recursos ORION - SIN
 * import de Next.js/Supabase (solo de resourceContent.ts, por ruta
 * RELATIVA con extension .ts explicita, mismo motivo documentado en
 * fichaForm.ts/athleteOwnership.ts), testeable con node --test.
 */

import type { ResourceType } from "../../../../lib/validation/resourceContent.ts";

export interface CatalogResourceLike {
  id: string;
  title: string;
  resource_type: string;
  availability: string | null;
  created_at: string;
}

export type CatalogTypeFilter = "all" | ResourceType;
export type CatalogAvailabilityFilter = "all" | "available" | "in_development" | "coming_soon";
export type CatalogSortOption = "name" | "recent" | "availability";

/** Filtra por tipo, disponibilidad y texto de búsqueda (solo
 * resources.title - el único campo común garantizado en los 3 tipos,
 * tal como se pidió). */
export function filterCatalogResources<T extends CatalogResourceLike>(
  resources: T[],
  { search, type, availability }: { search: string; type: CatalogTypeFilter; availability: CatalogAvailabilityFilter }
): T[] {
  const term = search.trim().toLowerCase();
  return resources.filter((r) => {
    if (type !== "all" && r.resource_type !== type) return false;
    if (availability !== "all" && r.availability !== availability) return false;
    if (term !== "" && !r.title.toLowerCase().includes(term)) return false;
    return true;
  });
}

const AVAILABILITY_SORT_WEIGHT: Record<string, number> = {
  available: 0,
  in_development: 1,
  coming_soon: 2,
};

/** Siempre con un criterio de desempate (nombre) para que el orden sea
 * determinista/estable incluso entre elementos "iguales" según el
 * criterio principal - mismo motivo que el desempate por id en
 * getResourceVersions(). Nunca muta el array recibido. */
export function sortCatalogResources<T extends CatalogResourceLike>(
  resources: T[],
  sortBy: CatalogSortOption
): T[] {
  const copy = [...resources];
  switch (sortBy) {
    case "name":
      return copy.sort((a, b) => a.title.localeCompare(b.title, "es"));
    case "recent":
      return copy.sort((a, b) => {
        const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        return diff !== 0 ? diff : a.title.localeCompare(b.title, "es");
      });
    case "availability":
      return copy.sort((a, b) => {
        const wa = a.availability ? AVAILABILITY_SORT_WEIGHT[a.availability] ?? 99 : 99;
        const wb = b.availability ? AVAILABILITY_SORT_WEIGHT[b.availability] ?? 99 : 99;
        return wa !== wb ? wa - wb : a.title.localeCompare(b.title, "es");
      });
  }
}
