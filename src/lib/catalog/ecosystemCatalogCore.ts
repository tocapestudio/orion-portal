/**
 * Logica PURA del agregador de Recursos ORION - recibe las filas ya
 * consultadas de core.modalities/core.activity_catalog como argumentos
 * planos (sin Supabase/Next.js importado aqui), mismo patron ya
 * establecido en playAttemptCore.ts: comprobable con node --test, sin
 * arrastrar next/headers. ecosystemCatalog.ts (el wrapper fino con el
 * cliente real) es el unico sitio que llama a esta funcion con datos
 * reales.
 */

import { ECOSYSTEM_MODULE_IDS, type EcosystemModuleId, type EcosystemModuleSummary, type EcosystemResource } from "./ecosystemTypes.ts";
import { PLAY_REGISTRY } from "./playRegistry.ts";
import { TOOLS_REGISTRY } from "./toolsRegistry.ts";
import { REACT_REGISTRY } from "./reactRegistry.ts";
import { FRAME_REGISTRY } from "./frameRegistry.ts";
import { MANUAL_REGISTRY } from "./manualRegistry.ts";

const REGISTRIES_BY_MODULE: Record<EcosystemModuleId, typeof PLAY_REGISTRY> = {
  play: PLAY_REGISTRY,
  tools: TOOLS_REGISTRY,
  react: REACT_REGISTRY,
  frame: FRAME_REGISTRY,
  manual: MANUAL_REGISTRY,
};

export interface ModalityRow {
  id: string;
  label: string;
  requires_device: boolean;
}

export interface ActivityCatalogRow {
  id: string;
  modality_id: string;
  name: string;
}

/**
 * Construye el catalogo completo. Para cada recurso con
 * `activityCatalogName` no nulo, comprueba si existe una fila real en
 * `activities` con ese `name` para su `moduleId` - si no la encuentra,
 * DEGRADA `declaredState` a "partial" (nunca lo mejora, nunca degrada
 * un estado que ya fuera "conceptual"/"in_development"). Si la fila
 * aparece en el futuro (p.ej. un administrador la crea), esta misma
 * funcion ya lo reflejaria como "available" sin tocar ningun registro.
 */
export function buildEcosystemCatalog(
  modalities: ModalityRow[],
  activities: ActivityCatalogRow[]
): EcosystemModuleSummary[] {
  return ECOSYSTEM_MODULE_IDS.map((moduleId) => {
    const modality = modalities.find((m) => m.id === moduleId);
    const definitions = REGISTRIES_BY_MODULE[moduleId];

    const resources: EcosystemResource[] = definitions.map((def) => {
      if (def.activityCatalogName === null) {
        return { ...def, state: def.declaredState, missingActivityCatalogRow: false };
      }
      const found = activities.some(
        (a) => a.modality_id === moduleId && a.name === def.activityCatalogName
      );
      if (found) {
        return { ...def, state: def.declaredState, missingActivityCatalogRow: false };
      }
      const degraded = def.declaredState === "available" ? "partial" : def.declaredState;
      return { ...def, state: degraded, missingActivityCatalogRow: true };
    });

    return {
      moduleId,
      // Si core.modalities no devolviera la fila esperada (no deberia
      // pasar - son 5 filas fijas, ya confirmadas), se cae a un texto
      // generico en vez de lanzar, para que un fallo de red/consulta en
      // UNA fila no tire abajo las otras 4.
      label: modality?.label ?? moduleId,
      requiresDevice: modality?.requires_device ?? false,
      resources,
    };
  });
}
