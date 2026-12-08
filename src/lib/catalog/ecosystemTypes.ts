/**
 * Tipos compartidos del catalogo de Recursos ORION (Fase 1 - solo la
 * capa de datos, sin pantallas todavia). Deliberadamente sin ningun
 * import de Next.js/Supabase - mismo criterio que effectiveConfig.ts/
 * resourceContent.ts, para poder probarse con node --test.
 */

/** Los 5 modulos reales de core.modalities (confirmado con consulta
 * directa de solo lectura: id/label/requires_device, exactamente estas
 * 5 filas, ninguna mas). */
export const ECOSYSTEM_MODULE_IDS = ["play", "tools", "react", "frame", "manual"] as const;
export type EcosystemModuleId = (typeof ECOSYSTEM_MODULE_IDS)[number];

/**
 * Categoria del recurso dentro de un modulo - eje ORTOGONAL al
 * resource_type de core.resources (ficha/session/physical_material),
 * que sigue sin tener ninguna columna de "modulo"/"categoria de
 * ecosistema" (hallazgo de la auditoria previa). Estas 5 categorias
 * son las mismas que ya aprobaste en la propuesta de arquitectura.
 */
export const RESOURCE_CATEGORY_VALUES = ["exercise", "tool", "device", "manual_resource", "prototype"] as const;
export type ResourceCategory = (typeof RESOURCE_CATEGORY_VALUES)[number];

export const RESOURCE_CATEGORY_LABELS: Record<ResourceCategory, string> = {
  exercise: "Ejercicio digital",
  tool: "Herramienta digital",
  device: "Dispositivo",
  manual_resource: "Recurso manual",
  prototype: "Prototipo",
};

/** Los 4 estados conceptuales aprobados. "No marques como disponible
 * ningun recurso que no tenga implementacion funcional demostrable" -
 * ver cada registro (playRegistry.ts/toolsRegistry.ts/...) para como se
 * decide cada uno, con su propia justificacion citada. */
export const RESOURCE_STATE_VALUES = ["available", "partial", "in_development", "conceptual"] as const;
export type ResourceState = (typeof RESOURCE_STATE_VALUES)[number];

export const RESOURCE_STATE_LABELS: Record<ResourceState, string> = {
  available: "Disponible",
  partial: "Parcialmente implementado",
  in_development: "En desarrollo",
  conceptual: "Conceptual",
};

/**
 * Descriptor de UN parametro de configuracion real - `name` siempre
 * derivado del nombre de campo real de la interfaz de configuracion
 * correspondiente (ver cada registro para el mecanismo exacto de
 * derivacion/verificacion, distinto segun si la interfaz esta
 * exportada o no). `type` es solo una pista de presentacion (no una
 * validacion), escrita a mano.
 */
export interface ConfigParamDescriptor {
  name: string;
  type: string;
}

/**
 * Un recurso individual del catalogo. `activityCatalogName`, cuando no
 * es null, es el `name` que ESTE recurso deberia tener como fila de
 * core.activity_catalog para la modalidad correspondiente - el
 * agregador (ecosystemCatalogCore.ts) lo contrasta contra las filas
 * reales para decidir si el estado "available" realmente se sostiene
 * hoy, en vez de fiarse de un valor fijo que podria quedar
 * desactualizado si algun dia se crea (o se borra) esa fila.
 */
export interface EcosystemResourceDefinition {
  id: string;
  moduleId: EcosystemModuleId;
  category: ResourceCategory;
  title: string;
  description: string;
  /** Ruta real de la aplicacion para probarlo/consultarlo, o null si
   * hoy no existe ninguna (nunca se inventa una ruta rota). */
  href: string | null;
  configParams: ConfigParamDescriptor[];
  /** Si no es null, el agregador comprueba que exista una fila real en
   * core.activity_catalog con este `name` para `moduleId` - ver
   * requiresActivityCatalogRow en cada registro para cuando aplica. */
  activityCatalogName: string | null;
  /** Estado declarado por el registro ANTES de contrastar con la base
   * de datos - para recursos sin dependencia de activity_catalog
   * (herramientas, dispositivos, conceptuales), este es el estado
   * final. Para recursos de Play con activityCatalogName, el agregador
   * puede DEGRADARLO (nunca mejorarlo) si la fila real no existe. */
  declaredState: ResourceState;
}

export interface EcosystemResource extends EcosystemResourceDefinition {
  /** Estado final, ya contrastado con la base de datos real. */
  state: ResourceState;
  /** true si activityCatalogName se declaro pero no se encontro
   * ninguna fila real con ese nombre para este modulo - la causa
   * concreta de una posible degradacion de estado. */
  missingActivityCatalogRow: boolean;
}

export interface EcosystemModuleSummary {
  moduleId: EcosystemModuleId;
  /** Del core.modalities.label real - nunca un texto inventado aqui. */
  label: string;
  requiresDevice: boolean;
  resources: EcosystemResource[];
}
