import Link from "next/link";
import SecondaryScreenShell from "@/components/layout/SecondaryScreenShell";
import { ShieldCheckIcon } from "../BibliotecaIcons";
import { ModuleIcon } from "@/app/(portal)/visual-lab/moduleMeta";
import { getEcosystemCatalog } from "@/lib/catalog/ecosystemCatalog";
import type { EcosystemModuleId, EcosystemModuleSummary, ResourceState } from "@/lib/catalog/ecosystemTypes";

/**
 * Fase 2 de Recursos ORION: portada de los 5 modulos del ecosistema.
 * Sustituye a la antigua exploracion de core.resources
 * (RecursosOrionClient.tsx queda sin usar desde aqui, sin borrar nada -
 * mismo criterio ya aplicado a Mis fichas/Recursos guardados al
 * retirarlas del menu principal de Biblioteca). Toda la informacion de
 * esta pagina viene de getEcosystemCatalog() (Fase 1) - no se vuelve a
 * consultar core.resources directamente aqui.
 */

/** Textos de presentacion de esta portada - deliberadamente DISTINTOS
 * de `description` en cada registro de Fase 1 (eso describe un
 * RECURSO concreto; esto describe el MODULO en conjunto, para esta
 * pantalla en particular). No se modifica ningun registro de Fase 1. */
// Excluye "manual" a proposito, a nivel de TIPO (no solo por no
// destructurarlo mas abajo) - esta portada no debe mostrar nada de
// Manual; si alguien intentara en el futuro pasar su modulo a
// ModuleButton, faltaria su entrada aqui y dejaria de compilar.
const MODULE_PRESENTATION: Record<Exclude<EcosystemModuleId, "manual">, { title: string; description: string }> = {
  play: { title: "ORION Play", description: "Ejercicios de entrenamiento visual y cognitivo." },
  tools: { title: "ORION Tools", description: "Herramientas digitales para evaluación y entrenamiento visual." },
  react: { title: "ORION React", description: "Entrenamiento mediante dispositivos de reacción." },
  frame: { title: "ORION Frame", description: "Sistema de entrenamiento visual mediante un marco LED interactivo." },
};

/** Orden de prioridad para el resumen de texto y para elegir el color
 * del indicador de estado general (el mas favorable presente). */
const STATE_PRIORITY: ResourceState[] = ["available", "partial", "in_development", "conceptual"];

const STATE_COUNT_LABELS: Record<ResourceState, (n: number) => string> = {
  available: (n) => `${n} disponible${n === 1 ? "" : "s"}`,
  partial: (n) => `${n} parcial${n === 1 ? "" : "es"}`,
  in_development: (n) => `${n} en desarrollo`,
  conceptual: (n) => `${n} conceptual${n === 1 ? "" : "es"}`,
};

/** Escala de intensidad descendente, solo con tokens ya existentes y
 * verificados (nunca orion-navy-50, que no existe en globals.css - ver
 * auditoria previa). Discreta a proposito: un punto pequeño, igual de
 * tamaño en las 5 tarjetas, nunca una superficie grande. */
const STATE_DOT_CLASSES: Record<ResourceState, string> = {
  available: "bg-orion-pistachio-600",
  partial: "bg-orion-navy-400",
  in_development: "bg-orion-navy-300",
  conceptual: "bg-orion-navy-200",
};

function summarizeModule(module: EcosystemModuleSummary): { text: string; dotClass: string } {
  const counts: Partial<Record<ResourceState, number>> = {};
  for (const resource of module.resources) {
    counts[resource.state] = (counts[resource.state] ?? 0) + 1;
  }

  const parts = STATE_PRIORITY.filter((state) => (counts[state] ?? 0) > 0).map((state) =>
    STATE_COUNT_LABELS[state](counts[state] as number)
  );

  if (parts.length === 0) {
    return { text: "Sin recursos todavía", dotClass: STATE_DOT_CLASSES.conceptual };
  }

  const bestState = STATE_PRIORITY.find((state) => (counts[state] ?? 0) > 0) ?? "conceptual";
  return { text: parts.join(" · "), dotClass: STATE_DOT_CLASSES[bestState] };
}

const MODULE_HREFS: Record<Exclude<EcosystemModuleId, "manual">, string> = {
  play: "/biblioteca/recursos-orion/play",
  tools: "/biblioteca/recursos-orion/tools",
  react: "/biblioteca/recursos-orion/react",
  frame: "/biblioteca/recursos-orion/frame",
};

/**
 * Rediseño de distribucion (tomando como referencia el menu de Visual
 * Lab, visual-lab/page.tsx: un modulo protagonista arriba + el resto
 * en una fila de tarjetas iguales debajo) - a diferencia de ese menu,
 * aqui las 4 tarjetas siguen siendo BLANCAS (identidad pedida
 * explicitamente para esta pantalla: "tarjetas blancas", sin el fondo
 * navy oscuro que usa el Play de Visual Lab) - un unico componente
 * para las 4, con una variante de tamaño, para que compartan
 * exactamente el mismo sistema (borde/sombra/hover/focus/estructura
 * interna), solo Play crece de icono/tipografia/padding.
 */
/**
 * Esta pagina solo llama a ModuleButton con play/react/frame/tools
 * (ver el filtrado explicito de RecursosOrionPage mas abajo, "manual"
 * nunca llega aqui) - de ahi el cast puntual al indexar
 * MODULE_PRESENTATION/MODULE_HREFS, cuyo TIPO ya excluye "manual" como
 * clave valida (si alguna vez se llamara con manual, esas dos lineas
 * de abajo lanzarian en tiempo de ejecucion, nunca mostrarian nada de
 * Manual en silencio).
 */
function ModuleButton({ module, variant }: { module: EcosystemModuleSummary; variant: "hero" | "normal" }) {
  const moduleId = module.moduleId as Exclude<EcosystemModuleId, "manual">;
  const presentation = MODULE_PRESENTATION[moduleId];
  const summary = summarizeModule(module);
  const isHero = variant === "hero";

  return (
    <Link
      href={MODULE_HREFS[moduleId]}
      className={`flex flex-col justify-between gap-4 rounded-xl border border-orion-navy-100 bg-white shadow-sm transition hover:border-orion-navy-400 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400 focus-visible:ring-offset-2 ${
        isHero ? "p-6" : "p-5"
      }`}
    >
      <div className="flex items-center gap-4">
        <div
          className={`flex shrink-0 items-center justify-center rounded-lg bg-orion-navy-100 ${
            isHero ? "h-14 w-14" : "h-12 w-12"
          }`}
        >
          <ModuleIcon
            moduleId={module.moduleId}
            className={`text-orion-navy-700 ${isHero ? "h-8 w-8" : "h-7 w-7"}`}
          />
        </div>
        <div className="min-w-0">
          <h3 className={`font-bold text-orion-navy-900 ${isHero ? "text-xl" : "text-base"}`}>
            {presentation.title}
          </h3>
          <p className={`mt-0.5 leading-snug text-orion-navy-500 ${isHero ? "text-sm" : "text-xs"}`}>
            {presentation.description}
          </p>
        </div>
      </div>

      {/* Zona inferior de recuentos, separada por un borde sutil -
          misma posicion/estructura en las 4 tarjetas. */}
      <div className="flex items-center gap-2 border-t border-orion-navy-100 pt-3">
        <span aria-hidden title={summary.text} className={`h-2 w-2 shrink-0 rounded-full ${summary.dotClass}`} />
        <p className="text-xs font-medium text-orion-navy-600">{summary.text}</p>
      </div>
    </Link>
  );
}

export default async function RecursosOrionPage() {
  const catalog = await getEcosystemCatalog();

  // "manual" queda fuera de esta portada (pedido explicito) - se sigue
  // calculando/devolviendo igual por getEcosystemCatalog(), solo se
  // omite al renderizar; su registro (manualRegistry.ts) no se toca.
  const play = catalog.find((m) => m.moduleId === "play");
  const react = catalog.find((m) => m.moduleId === "react");
  const frame = catalog.find((m) => m.moduleId === "frame");
  const tools = catalog.find((m) => m.moduleId === "tools");

  return (
    <SecondaryScreenShell
      fallbackHref="/biblioteca"
      backSlot={
        // Mismo criterio exacto ya resuelto en biblioteca/page.tsx:
        // items-start (no items-center) + mt-1 en el icono, para que se
        // alinee con el centro vertical real del titulo (text-3xl,
        // altura de linea 36px; icono 28px -> 4px de margen superior),
        // sin que el subtitulo condicione la alineacion.
        <div className="flex items-start gap-3">
          <ShieldCheckIcon className="mt-1 h-7 w-7 text-orion-navy-700" />
          <div>
            <h1 className="text-3xl font-bold text-orion-navy-900">Recursos ORION</h1>
            <p className="text-sm text-orion-navy-500">
              Explora los módulos, herramientas y recursos del ecosistema ORION Visual Lab
            </p>
          </div>
        </div>
      }
    >
      <div className="mx-auto max-w-5xl space-y-3">
        {play && <ModuleButton module={play} variant="hero" />}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {react && <ModuleButton module={react} variant="normal" />}
          {frame && <ModuleButton module={frame} variant="normal" />}
          {tools && <ModuleButton module={tools} variant="normal" />}
        </div>
      </div>
    </SecondaryScreenShell>
  );
}
