import { notFound } from "next/navigation";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { getEcosystemCatalog } from "@/lib/catalog/ecosystemCatalog";
import { PLAY_EXERCISE_ICONS, ResourceStateBadge } from "@/lib/catalog/presentation";
import { PLAY_FICHA_CONTENT } from "@/lib/catalog/playFichaContent";
import { BoltIcon } from "@/components/orionPlay/icons";
import PlayFichaClient from "./PlayFichaClient";

/**
 * Fase 3B de Recursos ORION: ficha individual de un ejercicio de ORION
 * Play. Unica fuente de la lista/estado/href/parametros "verificados":
 * getEcosystemCatalog() (Fase 1, igual que el listado de Fase 3A) - la
 * prosa y el detalle de configuracion vienen de playFichaContent.ts
 * (Fase 3B), nunca de un dato inventado aqui. El cuerpo interactivo
 * (indice sticky + paneles desplegables) vive en PlayFichaClient.tsx -
 * este Server Component solo resuelve los datos y la cabecera.
 */
export default async function PlayFichaPage({
  params,
}: {
  params: Promise<{ recurso: string }>;
}) {
  const { recurso } = await params;

  const catalog = await getEcosystemCatalog();
  const play = catalog.find((m) => m.moduleId === "play");
  const resource = play?.resources.find((r) => r.id === recurso);
  const content = PLAY_FICHA_CONTENT[recurso];
  // Si el catalogo no conoce este id, o si (por ahora) no se ha escrito
  // su ficha, no mostrar una pantalla a medias - 404 real.
  if (!resource || !content) notFound();

  const Icon = PLAY_EXERCISE_ICONS[resource.id] ?? BoltIcon;

  return (
    <SecondaryScreenShell
      // fallbackHref (BackButton/router.back), NO backHref (StaticBackLink):
      // backHref siempre hace un push nuevo al pulsar "Volver", incluso
      // cuando ya existe una entrada real de "ORION Play" justo detras en
      // el historial - eso duplicaba la entrada y producia un bucle
      // Ficha<->Play al volver dos veces seguidas. fallbackHref usa
      // router.back() cuando hay historial interno real (el caso normal:
      // Biblioteca -> Recursos ORION -> Play -> Ficha) y solo cae a un
      // push fijo a este listado cuando no hay historial interno (entrada
      // directa por URL) - mismo patron ya usado en el listado de Play y
      // en la portada de Recursos ORION.
      fallbackHref="/biblioteca/recursos-orion/play"
      backSlot={
        <div className="flex items-start gap-3">
          <div className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-orion-navy-100">
            <Icon className="h-6 w-6 text-orion-navy-700" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-3xl font-bold text-orion-navy-900">{resource.title}</h1>
              <ResourceStateBadge state={resource.state} />
            </div>
            <p className="text-sm text-orion-navy-500">ORION Play · {resource.description}</p>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-4xl">
        <PlayFichaClient resource={resource} content={content} />
      </div>
    </SecondaryScreenShell>
  );
}
