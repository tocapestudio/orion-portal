import { notFound } from "next/navigation";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { ModuleIcon } from "@/app/(portal)/visual-lab/moduleMeta";
import { getEcosystemCatalog } from "@/lib/catalog/ecosystemCatalog";
import PlayResourcesClient from "./PlayResourcesClient";

/**
 * Fase 3A de Recursos ORION: primer listado real de un modulo (ORION
 * Play), patron visual/funcional para Tools/React/Frame. Unica fuente
 * de datos: getEcosystemCatalog() (Fase 1) - nunca se escriben a mano
 * los 4 ejercicios ni sus estados aqui.
 */
export default async function RecursosOrionPlayPage() {
  const catalog = await getEcosystemCatalog();
  const play = catalog.find((m) => m.moduleId === "play");
  // No deberia pasar nunca (play es uno de los 5 modulos fijos de
  // core.modalities) - notFound() en vez de una pantalla rota si
  // alguna vez el agregador no lo devolviera.
  if (!play) notFound();

  return (
    <SecondaryScreenShell
      fallbackHref="/biblioteca/recursos-orion"
      backSlot={
        // Mismo criterio de alineacion ya corregido en Biblioteca y en
        // la portada de Recursos ORION: items-start + mt-1 en el icono.
        <div className="flex items-start gap-3">
          <ModuleIcon moduleId="play" className="mt-1 h-7 w-7 text-orion-navy-700" />
          <div>
            <h1 className="text-3xl font-bold text-orion-navy-900">ORION Play</h1>
            <p className="text-sm text-orion-navy-500">Ejercicios de entrenamiento visual y cognitivo</p>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-4xl">
        <PlayResourcesClient resources={play.resources} />
      </div>
    </SecondaryScreenShell>
  );
}
