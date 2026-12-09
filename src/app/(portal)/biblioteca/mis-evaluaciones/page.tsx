import { getEvaluationTemplates } from "@/lib/data/library";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { ClipboardCheckIcon } from "../BibliotecaIcons";
import EvaluationsClient from "./EvaluationsClient";
import { PageTitle } from "@/components/ui/Typography";

export default async function MisEvaluacionesPage() {
  const { own, defaults } = await getEvaluationTemplates();

  return (
    <SecondaryScreenShell
      fallbackHref="/biblioteca"
      backSlot={
        <div className="flex items-start gap-3">
          <ClipboardCheckIcon className="mt-1 h-7 w-7 text-orion-navy-700" />
          <div>
            <PageTitle>Mis evaluaciones</PageTitle>
            <p className="text-sm text-orion-navy-500">Protocolos y evaluaciones</p>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-3xl space-y-4">
        <p className="text-sm text-orion-navy-500">
          Plantillas reutilizables que puedes aplicar en las evaluaciones clínicas de tus
          deportistas — no son las evaluaciones ya registradas en cada perfil, ni las actividades
          de una sesión.
        </p>
        <EvaluationsClient own={own} defaults={defaults} />
      </div>
    </SecondaryScreenShell>
  );
}
