/**
 * Registro descriptivo de ORION Frame - confirmado en la auditoria
 * previa: cero codigo funcional (sin ruta propia, sin componentes, sin
 * fila en activity_catalog). Todo lo que existe es una etiqueta de
 * estado ("Próximamente", moduleMeta.tsx MODULE_STATUS.frame), una
 * descripcion corta y un icono decorativo - el documento de diseño de
 * hardware referenciado en el codigo
 * (ORION_Core_Fase8_DEVICE_FOUNDATION_DESIGN_v1.md) no esta en este
 * repositorio.
 */

import type { EcosystemResourceDefinition } from "./ecosystemTypes.ts";

export const FRAME_REGISTRY: EcosystemResourceDefinition[] = [
  {
    id: "frame-device",
    moduleId: "frame",
    category: "device",
    title: "ORION Frame",
    description: "Estímulos periféricos para atención y consciencia direccional. En fase de diseño de hardware.",
    // Ruta generica real ([modality]/page.tsx) - muestra el aviso de
    // estado, nunca una funcionalidad simulada.
    href: "/visual-lab/frame",
    activityCatalogName: null,
    declaredState: "conceptual",
    configParams: [],
  },
];
