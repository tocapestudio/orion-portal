import { getMyResources, getMyTrashedResources } from "@/lib/data/resources";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { BooksStackIcon } from "../BibliotecaIcons";
import SesionesClient from "./SesionesClient";

/**
 * "Mis sesiones": rutinas/plantillas REUTILIZABLES diseñadas por el
 * profesional (core.resources, resource_type='session') - NO el
 * historial de ejecuciones reales de un atleta (eso sigue viviendo en
 * core.sessions/session_activities/results, sin relación con esta
 * pantalla). Mismo patrón que mis-fichas/page.tsx.
 */
export default async function MisSesionesPage() {
  const [resources, trashedResources] = await Promise.all([
    getMyResources("session"),
    getMyTrashedResources("session"),
  ]);

  return (
    <SecondaryScreenShell
      fallbackHref="/biblioteca"
      backSlot={
        <div className="flex items-start gap-3">
          <BooksStackIcon className="mt-1 h-7 w-7 text-orion-navy-700" />
          <div>
            <h1 className="text-3xl font-bold text-orion-navy-900">Mis sesiones</h1>
            <p className="text-sm text-orion-navy-500">Rutinas reutilizables para tus sesiones</p>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-4xl space-y-4">
        <SesionesClient resources={resources} trashedResources={trashedResources} />
      </div>
    </SecondaryScreenShell>
  );
}
