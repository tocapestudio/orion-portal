import type { SessionElement } from "@/lib/validation/sessionContent";
import type { SessionCatalogs } from "./SessionCatalogs";

/**
 * Resuelve la etiqueta de presentación de un elemento a partir de su
 * referencia estable (activityCatalogId/evaluationTemplateId/
 * resourceId) contra los catálogos ya cargados - usado SOLO para
 * mostrar (ReadOnlyView, comparación de versiones), nunca para
 * decidir nada. Si la referencia ya no se encuentra en el catálogo
 * (borrada/no visible), lo indica explícitamente en vez de ocultar el
 * elemento - la sesión sigue guardando el id tal cual, esto es
 * puramente de presentación.
 */
export function resolveElementLabel(element: SessionElement, catalogs: SessionCatalogs): string {
  switch (element.type) {
    case "digital_exercise": {
      const activity = catalogs.activities.find((a) => a.id === element.activityCatalogId);
      if (!activity) return "Ejercicio no encontrado";
      const modality = catalogs.modalities.find((m) => m.id === activity.modality_id);
      return `${modality?.label ?? activity.modality_id} · ${activity.name}`;
    }
    case "evaluation": {
      const evaluation = [...catalogs.evaluations.own, ...catalogs.evaluations.defaults].find(
        (e) => e.id === element.evaluationTemplateId
      );
      return evaluation?.name ?? "Evaluación no encontrada";
    }
    case "resource_reference": {
      const resource = [...catalogs.fichas.own, ...catalogs.fichas.official].find(
        (r) => r.id === element.resourceId
      );
      return resource?.title ?? "Ficha no encontrada";
    }
    case "physical_material":
      return element.name;
  }
}
