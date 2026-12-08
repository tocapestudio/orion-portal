"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { EcosystemResource } from "@/lib/catalog/ecosystemTypes";
import type { PlayFichaContent, PlayFichaScreenshot } from "@/lib/catalog/playFichaContent";
import { PLAY_EXERCISE_ICONS, ResourceStateBadge } from "@/lib/catalog/presentation";
import { BoltIcon } from "@/components/orionPlay/icons";

type SectionId = "descripcion" | "funcionamiento" | "configuracion" | "capturas" | "info-tecnica";

const SECTIONS: { id: SectionId; label: string }[] = [
  { id: "descripcion", label: "Descripción" },
  { id: "funcionamiento", label: "Funcionamiento" },
  { id: "configuracion", label: "Configuración" },
  { id: "capturas", label: "Capturas" },
  { id: "info-tecnica", label: "Información técnica" },
];

/**
 * Cuerpo interactivo de una ficha de ORION Play (Fase 3B, segunda
 * pasada): indice sticky + 5 paneles desplegables. Recibe `resource`
 * (Fase 1, estado/href reales) y `content` (Fase 3B, prosa/parametros
 * reales) ya resueltos por el Server Component - este archivo NO
 * vuelve a tocar getEcosystemCatalog()/playFichaContent.ts como fuente,
 * solo los presenta.
 *
 * Todas las secciones empiezan PLEGADAS (pedido explicito en el
 * refinamiento de navegacion) - abrirlas, una a una o desde el indice,
 * es siempre una accion explicita de quien consulta la ficha. Ningun
 * contenido se elimina: solo queda oculto hasta que se despliega.
 */
export default function PlayFichaClient({
  resource,
  content,
}: {
  resource: EcosystemResource;
  content: PlayFichaContent;
}) {
  // Resuelto aqui mismo (no recibido como prop) - un componente de
  // icono no es un valor serializable entre Server y Client Components;
  // PLAY_EXERCISE_ICONS es un simple import, no cruza esa frontera.
  const Icon = PLAY_EXERCISE_ICONS[resource.id] ?? BoltIcon;
  const [open, setOpen] = useState<Record<SectionId, boolean>>({
    descripcion: false,
    funcionamiento: false,
    configuracion: false,
    capturas: false,
    "info-tecnica": false,
  });
  const [activeId, setActiveId] = useState<SectionId>("descripcion");
  const sectionRefs = useRef<Record<SectionId, HTMLElement | null>>({
    descripcion: null,
    funcionamiento: null,
    configuracion: null,
    capturas: null,
    "info-tecnica": null,
  });

  useEffect(() => {
    // root: null (viewport) funciona igual en movil (toda la pagina
    // hace scroll) que en escritorio (el scroll real ocurre en el
    // contenedor lg:overflow-y-auto de SecondaryScreenShell): en ambos
    // casos lo que importa es que seccion queda visible en la pantalla,
    // no cual elemento es el que tiene overflow. Se resalta la cabecera
    // de seccion mas cercana a la parte superior visible.
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const topId = visible[0]?.target.getAttribute("data-section-id") as SectionId | undefined;
        if (topId) setActiveId(topId);
      },
      { rootMargin: "-10% 0px -70% 0px", threshold: 0 }
    );
    Object.values(sectionRefs.current).forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  function goToSection(id: SectionId) {
    setOpen((prev) => ({ ...prev, [id]: true }));
    requestAnimationFrame(() => {
      sectionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  const canAccess = resource.state === "available" && resource.href !== null;

  return (
    <div className="lg:grid lg:grid-cols-[168px_minmax(0,1fr)] lg:items-start lg:gap-10">
      {/* Indice lateral: enlaces de texto simples (sin fondo/borde/
          sombra de boton) - en movil es una fila que envuelve encima
          del contenido (sin scroll propio ni desplazamiento horizontal);
          en escritorio pasa a columna y se fija con el mismo patron
          `lg:sticky lg:top-4 lg:self-start` ya usado en las barras
          laterales de las herramientas de Visual Lab. */}
      <nav className="mb-4 flex flex-row flex-wrap gap-x-4 gap-y-1 lg:sticky lg:top-4 lg:mb-0 lg:flex-col lg:items-start lg:gap-y-2 lg:self-start">
        {SECTIONS.map((s) => {
          const isActive = activeId === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => goToSection(s.id)}
              aria-current={isActive ? "true" : undefined}
              className={`-ml-px border-l-2 pl-3 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400 ${
                isActive
                  ? "border-orion-navy-700 font-semibold text-orion-navy-900"
                  : "border-transparent text-orion-navy-500 hover:text-orion-navy-700"
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </nav>

      <div className="space-y-4 pb-8">
        {canAccess && (
          <a
            href={resource.href as string}
            className="inline-flex w-fit items-center rounded-lg border border-orion-navy-200 bg-white px-4 py-2 text-sm font-semibold text-orion-navy-700 transition hover:bg-orion-navy-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400"
          >
            Probar ejercicio
          </a>
        )}

        <Panel
        id="descripcion"
        title="Descripción"
        open={open.descripcion}
        onToggle={() => setOpen((p) => ({ ...p, descripcion: !p.descripcion }))}
        setRef={(el) => (sectionRefs.current.descripcion = el)}
      >
        <Field label="Qué es">{content.overview.whatIsIt}</Field>
        <Field label="Objetivo">{content.overview.objective}</Field>
        <Field label="Dinámica">{content.overview.dynamic}</Field>
        <Field label="Qué hace el participante">{content.overview.participantAction}</Field>
        <Field label="Qué registra el ejercicio">
          <ul className="list-inside list-disc space-y-1">
            {content.overview.recordedCapabilities.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </Field>
      </Panel>

      <Panel
        id="funcionamiento"
        title="Funcionamiento"
        open={open.funcionamiento}
        onToggle={() => setOpen((p) => ({ ...p, funcionamiento: !p.funcionamiento }))}
        setRef={(el) => (sectionRefs.current.funcionamiento = el)}
      >
        <SubList label="Presentación de estímulos" items={content.mechanics.presentation} />
        <SubList label="Respuesta esperada" items={content.mechanics.expectedResponse} />
        <SubList label="Avance entre intentos" items={content.mechanics.advance} />
        <SubList label="Condiciones de fin" items={content.mechanics.endConditions} />
        <SubList label="Qué ocurre al terminar" items={content.mechanics.onFinish} />
        <SubList label="Particularidades" items={content.mechanics.particularities} />
      </Panel>

      <Panel
        id="configuracion"
        title="Configuración"
        open={open.configuracion}
        onToggle={() => setOpen((p) => ({ ...p, configuracion: !p.configuracion }))}
        setRef={(el) => (sectionRefs.current.configuracion = el)}
      >
        <p className="mb-3 text-xs text-orion-navy-500">
          Información de los parámetros reales de este ejercicio, con carácter informativo — no es un formulario.
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {content.configParams.map((p) => (
            <div key={p.name} className="rounded-lg border border-orion-navy-100 p-3">
              <p className="text-sm font-semibold text-orion-navy-900">{p.label}</p>
              <p className="mt-0.5 font-mono text-xs text-orion-navy-400">{p.name}</p>
              <p className="mt-2 text-sm text-orion-navy-700">{p.description}</p>
              <div className="mt-2 flex flex-col gap-1 text-xs text-orion-navy-500">
                <span><span className="font-medium text-orion-navy-600">Tipo:</span> {p.type}</span>
                <span><span className="font-medium text-orion-navy-600">Por defecto:</span> {p.defaultValue}</span>
                <span><span className="font-medium text-orion-navy-600">Rango/opciones:</span> {p.range}</span>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel
        id="capturas"
        title="Capturas"
        open={open.capturas}
        onToggle={() => setOpen((p) => ({ ...p, capturas: !p.capturas }))}
        setRef={(el) => (sectionRefs.current.capturas = el)}
      >
        {content.screenshots.length > 0 ? (
          <CaptureGallery screenshots={content.screenshots} />
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-orion-navy-200 bg-orion-navy-100/40 p-8 text-center">
            <Icon className="h-10 w-10 text-orion-navy-300" />
            <p className="text-sm font-medium text-orion-navy-600">Captura real pendiente</p>
            <p className="max-w-sm text-xs text-orion-navy-400">
              Todavía no existe ninguna captura real de este ejercicio en el proyecto. Faltan: una captura de la
              pantalla de ejecución, una de la pantalla de configuración y una de la pantalla de resultados.
            </p>
          </div>
        )}
      </Panel>

      <Panel
        id="info-tecnica"
        title="Información técnica"
        open={open["info-tecnica"]}
        onToggle={() => setOpen((p) => ({ ...p, "info-tecnica": !p["info-tecnica"] }))}
        setRef={(el) => (sectionRefs.current["info-tecnica"] = el)}
      >
        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <TechRow label="Id interno" value={resource.id} mono />
          <TechRow label="Módulo" value="ORION Play (play)" />
          <TechRow label="Estado" custom={<ResourceStateBadge state={resource.state} />} />
          <TechRow label="Ruta real" value={resource.href ?? "No existe ninguna ruta real todavía"} mono={!!resource.href} />
          <TechRow label="Componente fuente" value={content.technical.sourceFile} mono />
        </dl>
        {content.technical.extraNotes.length > 0 && (
          <ul className="mt-3 list-inside list-disc space-y-1 text-xs text-orion-navy-500">
            {content.technical.extraNotes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        </Panel>
      </div>
    </div>
  );
}

function Panel({
  id,
  title,
  open,
  onToggle,
  setRef,
  children,
}: {
  id: SectionId;
  title: string;
  open: boolean;
  onToggle: () => void;
  setRef: (el: HTMLElement | null) => void;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      data-section-id={id}
      ref={setRef}
      className="scroll-mt-16 rounded-xl border border-orion-navy-100 bg-white shadow-sm"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400"
      >
        <h2 className="text-lg font-bold text-orion-navy-900">{title}</h2>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`h-5 w-5 shrink-0 text-orion-navy-400 transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && <div className="px-5 pb-5">{children}</div>}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 last:mb-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">{label}</p>
      <div className="mt-0.5 text-sm text-orion-navy-700">{children}</div>
    </div>
  );
}

function SubList({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="mb-4 last:mb-0">
      <p className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">{label}</p>
      <ul className="mt-1 list-inside list-disc space-y-1 text-sm text-orion-navy-700">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function TechRow({
  label,
  value,
  mono,
  custom,
}: {
  label: string;
  value?: string;
  mono?: boolean;
  custom?: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-orion-navy-400">{label}</dt>
      <dd className={`mt-0.5 text-orion-navy-700 ${mono ? "font-mono text-xs" : "text-sm"}`}>
        {custom ?? value}
      </dd>
    </div>
  );
}

/**
 * Galeria de capturas reales de un ejercicio - cuadricula de 2 columnas
 * en escritorio (1 en movil) + ampliacion simple y accesible mediante
 * un dialogo superpuesto (cierra con Escape, con el fondo o con el
 * boton de cerrar). Las imagenes nunca se deforman (object-cover en la
 * miniatura con relacion de aspecto fija 16:9 identica al original,
 * object-contain en la ampliacion).
 */
function CaptureGallery({ screenshots }: { screenshots: PlayFichaScreenshot[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  useEffect(() => {
    if (openIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenIndex(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openIndex]);

  const active = openIndex !== null ? screenshots[openIndex] : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {screenshots.map((shot, i) => (
          <button
            key={shot.src}
            type="button"
            onClick={() => setOpenIndex(i)}
            className="overflow-hidden rounded-lg border border-orion-navy-100 bg-white text-left shadow-sm transition hover:border-orion-navy-400 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400"
          >
            <div
              className="relative w-full bg-orion-navy-900"
              style={{ aspectRatio: `${shot.width} / ${shot.height}` }}
            >
              <Image
                src={shot.src}
                alt={shot.title}
                fill
                sizes="(min-width: 768px) 320px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="p-3">
              <p className="text-sm font-semibold text-orion-navy-900">{shot.title}</p>
              <p className="mt-0.5 text-xs text-orion-navy-500">{shot.description}</p>
            </div>
          </button>
        ))}
      </div>

      {active && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-orion-navy-950/80 p-4"
          onClick={() => setOpenIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(null)}
              aria-label="Cerrar"
              className="absolute -top-10 right-0 rounded-full p-1.5 text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-6 w-6">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
            <div
              className="relative w-full overflow-hidden rounded-lg bg-orion-navy-950"
              style={{ aspectRatio: `${active.width} / ${active.height}` }}
            >
              <Image
                src={active.src}
                alt={active.title}
                fill
                sizes="90vw"
                className="object-contain"
                priority
              />
            </div>
            <div className="mt-3 rounded-lg bg-white p-3">
              <p className="text-sm font-semibold text-orion-navy-900">{active.title}</p>
              <p className="mt-0.5 text-xs text-orion-navy-500">{active.description}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
