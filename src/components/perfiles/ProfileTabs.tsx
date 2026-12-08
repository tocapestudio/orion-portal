"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Program, ProgramParticipation } from "@/lib/data/programs";
import { PROGRAM_VISUAL, PROGRAM_VISUAL_FALLBACK } from "@/lib/programMeta";

const TRANSVERSAL_TABS = [
  { key: "evaluaciones-clinicas", label: "Evaluaciones" },
  { key: "rendimiento-visual", label: "Rendimiento" },
  { key: "objetivos", label: "Objetivos" },
  { key: "agenda", label: "Agenda" },
  { key: "historial", label: "Historial" },
];

// Orden fijo pedido para esta barra de pestañas (PRISMA, AVANZA, KERATOS) -
// distinto del DISPLAY_ORDER de programs.ts (prisma, keratos, avanza) que
// se usa en otras pantallas; cada uno responde a su propio encargo.
const PROGRAM_TAB_ORDER = ["prisma", "avanza", "keratos"];

// Mientras el contenido de un programa siga viviendo en general/page.tsx
// (Fase 2C, etapas todavia no ejecutadas), su pestaña dirige a General en
// vez de a su propia ruta (que daria 404 - no existe todavia). Al terminar
// la etapa que crea la pagina real de un programa, basta con cambiar su
// valor a `true` aqui - ningun otro sitio necesita tocarse.
const PROGRAM_PAGE_READY: Record<string, boolean> = {
  prisma: true,
  avanza: true,
  keratos: true,
};

interface ProgramTabInfo {
  programId: string;
  label: string;
  isActive: boolean;
}

/**
 * Una pestaña por programa con el que la persona tenga o haya tenido
 * alguna participación (cualquier estado) - nunca dos, ni siquiera si hay
 * varios periodos (reincorporaciones): si existe una fila activa, la
 * pestaña se trata como activa sin importar cuantos periodos historicos
 * previos tenga ese mismo programa.
 */
function buildProgramTabs(programs: Program[], participations: ProgramParticipation[]): ProgramTabInfo[] {
  const labelById = new Map(programs.map((p) => [p.id, p.label]));
  const tabs: ProgramTabInfo[] = [];

  for (const programId of PROGRAM_TAB_ORDER) {
    const hasParticipation = participations.some((p) => p.programId === programId);
    if (!hasParticipation) continue;

    const isActive = participations.some((p) => p.programId === programId && p.status === "active");
    tabs.push({ programId, label: labelById.get(programId) ?? programId, isActive });
  }

  return tabs;
}

function TabShell({
  href,
  active,
  discreet,
  children,
}: {
  href: string;
  active: boolean;
  /** Participación solo histórica (sin fila activa) - pestaña con menos
   * peso visual (font-normal en vez de font-medium). El resaltado de ruta
   * activa (borde/color) sigue siendo igual que en el resto de pestañas. */
  discreet: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm ${
        discreet ? "font-normal" : "font-medium"
      } ${
        active
          ? "border-orion-navy-700 text-orion-navy-900"
          : "border-transparent text-orion-navy-400 hover:text-orion-navy-700"
      }`}
    >
      {children}
    </Link>
  );
}

export default function ProfileTabs({
  athleteId,
  programs,
  participations,
}: {
  athleteId: string;
  /** Catalogo completo de programas (para resolver el label de cada pestaña). */
  programs: Program[];
  /** Historial COMPLETO de participaciones (cualquier estado) - ya cargado
   * por layout.tsx (Fase 2B), no se vuelve a consultar aqui. */
  participations: ProgramParticipation[];
}) {
  const pathname = usePathname();
  const programTabs = buildProgramTabs(programs, participations);

  const generalHref = `/perfiles/atleta/${athleteId}/general`;

  return (
    <div className="flex gap-1 overflow-x-auto border-b border-orion-navy-100">
      <TabShell href={generalHref} active={pathname.startsWith(generalHref)} discreet={false}>
        General
      </TabShell>

      {programTabs.map((tab) => {
        const ownHref = `/perfiles/atleta/${athleteId}/${tab.programId}`;
        const href = PROGRAM_PAGE_READY[tab.programId] ? ownHref : generalHref;
        const visual = PROGRAM_VISUAL[tab.programId] ?? PROGRAM_VISUAL_FALLBACK;
        return (
          <TabShell key={tab.programId} href={href} active={pathname.startsWith(ownHref)} discreet={!tab.isActive}>
            <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${visual.dot}`} />
            {tab.label}
          </TabShell>
        );
      })}

      {TRANSVERSAL_TABS.map((tab) => {
        const href = `/perfiles/atleta/${athleteId}/${tab.key}`;
        return (
          <TabShell key={tab.key} href={href} active={pathname.startsWith(href)} discreet={false}>
            {tab.label}
          </TabShell>
        );
      })}
    </div>
  );
}
