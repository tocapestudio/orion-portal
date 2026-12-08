/**
 * Registro descriptivo de ORION React - confirmado en la auditoria
 * previa (agente dedicado, verificado): la pagina de acceso a la PWA
 * externa SI es real y funcional; "flash"/"stroop" son 2 filas reales
 * de core.activity_catalog (modality_id='react') sin NINGUN codigo
 * correspondiente en este repositorio - "stroop" existe solo como un
 * tipo de metricas inerte dentro de ORION Play
 * (orionPlayV2/lib/types.ts:83-95), nunca producido por ningun
 * ejercicio real; "flash" no aparece en ningun archivo de codigo.
 *
 * Por eso, a diferencia de Play, aqui NO se contrasta contra
 * core.activity_catalog para decidir el estado: la fila SI existe para
 * ambos, pero eso no basta (ausencia total de codigo real) - el estado
 * "conceptual" se declara directamente, como un hecho ya verificado,
 * no como algo que el agregador deba recalcular.
 */

import type { EcosystemResourceDefinition } from "./ecosystemTypes.ts";

export const REACT_REGISTRY: EcosystemResourceDefinition[] = [
  {
    id: "react-bridge",
    moduleId: "react",
    category: "device",
    title: "ORION React",
    description: "Entrenamiento con los nodos físicos ORION React, por Bluetooth (app externa).",
    // Ruta real confirmada: react/page.tsx, enlaza a NEXT_PUBLIC_ORION_REACT_URL
    // (o su valor por defecto) - una PWA separada, ya construida fuera de
    // este repositorio.
    href: "/visual-lab/react",
    activityCatalogName: null,
    declaredState: "available",
    configParams: [],
  },
  {
    id: "flash",
    moduleId: "react",
    category: "exercise",
    title: "Flash",
    description: "Actividad registrada en el catálogo de ORION React, sin implementación en este repositorio.",
    href: null,
    activityCatalogName: null,
    declaredState: "conceptual",
    configParams: [],
  },
  {
    id: "stroop",
    moduleId: "react",
    category: "exercise",
    title: "Stroop",
    description: "Actividad registrada en el catálogo de ORION React; solo existe como tipo de métricas sin uso dentro de ORION Play, sin ejercicio real propio.",
    href: null,
    activityCatalogName: null,
    declaredState: "conceptual",
    configParams: [],
  },
];
