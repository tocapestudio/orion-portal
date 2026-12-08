import { BoltIcon, TargetIcon, EyeIcon, StopwatchIcon } from "@/components/orionPlay/icons";
import { RESOURCE_STATE_LABELS, type ResourceState } from "./ecosystemTypes";

/**
 * Presentacion visual COMPARTIDA del estado de un recurso del
 * ecosistema - pensada para reutilizarse en el listado de Play (esta
 * fase) y en los futuros listados de Tools/React/Frame, evitando
 * repetir el mismo mapa de colores en cada pantalla. La portada de
 * Recursos ORION (recursos-orion/page.tsx) NO se toca para reutilizar
 * esto - mantiene su propio mapa local, intacto, tal como se pidio.
 *
 * Misma escala de intensidad ya usada en la portada: solo tokens
 * verificados como existentes (nunca orion-navy-50, que no existe en
 * globals.css).
 */
export const RESOURCE_STATE_BADGE_CLASSES: Record<ResourceState, string> = {
  available: "bg-orion-pistachio-200 text-orion-navy-700",
  partial: "bg-orion-navy-200 text-orion-navy-700",
  in_development: "bg-orion-navy-100 text-orion-navy-600",
  conceptual: "bg-orion-navy-100 text-orion-navy-400",
};

export function ResourceStateBadge({ state }: { state: ResourceState }) {
  return (
    <span className={`inline-block w-fit shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${RESOURCE_STATE_BADGE_CLASSES[state]}`}>
      {RESOURCE_STATE_LABELS[state]}
    </span>
  );
}

/**
 * Icono especifico por ejercicio de ORION Play (no el icono generico del
 * modulo) - unica definicion compartida entre el listado
 * (PlayResourcesClient.tsx) y las fichas individuales ([recurso]/page.tsx),
 * para no mantener dos copias del mismo mapeo id -> icono.
 */
export const PLAY_EXERCISE_ICONS: Record<string, (props: { className?: string }) => React.ReactElement> = {
  "reaction-time": BoltIcon,
  "click-targets": TargetIcon,
  "visual-memory-precision": EyeIcon,
  "simple-reaction": StopwatchIcon,
};
