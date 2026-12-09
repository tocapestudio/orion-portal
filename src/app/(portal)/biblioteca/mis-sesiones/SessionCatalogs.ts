import type { ActivityCatalogRow, EvaluationTemplateRow } from "@/lib/data/library";
import type { ResourceRow } from "@/lib/data/resources";
import type { Modality } from "@/lib/data/visualLab";

/**
 * Catálogos de referencia para el selector de elementos del constructor
 * de bloques - se leen UNA vez en el servidor (page.tsx de "nueva" y de
 * "[id]" en edición) y se pasan como props, nunca se vuelven a
 * consultar desde el cliente. Ningún campo de aquí se copia dentro del
 * contenido de la sesión - solo se usan para mostrar las opciones y
 * resolver el id elegido.
 */
export interface SessionCatalogs {
  modalities: Modality[];
  activities: ActivityCatalogRow[];
  evaluations: { own: EvaluationTemplateRow[]; defaults: EvaluationTemplateRow[] };
  fichas: { own: ResourceRow[]; official: ResourceRow[] };
}
