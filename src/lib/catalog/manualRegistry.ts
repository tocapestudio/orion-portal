/**
 * Registro descriptivo de la modalidad "manual" - una unica fila real
 * en core.activity_catalog ("Brock + sacádicos", confirmada por
 * consulta directa), sin ninguna logica especifica propia: la ruta
 * generica [modality]/page.tsx solo muestra un registro de actividad
 * sin dispositivo, el mismo tratamiento que tendria cualquier otra
 * modalidad sin pagina dedicada.
 *
 * "Mis materiales" (core.physical_materials, inventario PROPIO del
 * profesional) es deliberadamente independiente de este catalogo
 * oficial - no se incluye aqui, tal como se acordo explicitamente.
 */

import type { EcosystemResourceDefinition } from "./ecosystemTypes.ts";

export const MANUAL_REGISTRY: EcosystemResourceDefinition[] = [
  {
    id: "brock-sacadicos",
    moduleId: "manual",
    category: "manual_resource",
    title: "Brock + sacádicos",
    description: "Registro manual de actividad sin dispositivo - utiliza directamente el flujo de sesiones de ORION Core.",
    href: "/visual-lab/manual",
    // Se declara aqui mismo, no se contrasta con la base de datos: a
    // diferencia de Play, el nombre exacto de esta fila no es un dato
    // critico para decidir el estado (ya se sabe, por auditoria, que no
    // hay ninguna logica especifica detras, solo el registro generico).
    activityCatalogName: null,
    declaredState: "conceptual",
    configParams: [],
  },
];
