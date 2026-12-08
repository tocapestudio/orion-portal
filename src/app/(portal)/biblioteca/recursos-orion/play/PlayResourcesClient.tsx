"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BoltIcon } from "@/components/orionPlay/icons";
import { PLAY_EXERCISE_ICONS, ResourceStateBadge } from "@/lib/catalog/presentation";
import { RESOURCE_STATE_LABELS, type EcosystemResource, type ResourceState } from "@/lib/catalog/ecosystemTypes";

type StateFilter = "all" | ResourceState;

const STATE_FILTERS: { value: StateFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "available", label: RESOURCE_STATE_LABELS.available },
  { value: "partial", label: RESOURCE_STATE_LABELS.partial },
  { value: "in_development", label: RESOURCE_STATE_LABELS.in_development },
  { value: "conceptual", label: RESOURCE_STATE_LABELS.conceptual },
];

function ExerciseCard({ resource }: { resource: EcosystemResource }) {
  const Icon = PLAY_EXERCISE_ICONS[resource.id] ?? BoltIcon;
  // Nunca se ofrece acceso cuando no esta disponible - ni para
  // "partial" (Visual Memory Precision hoy), aunque su href de demo
  // exista realmente: mostrar un boton aqui sugeriria que se puede
  // usar con normalidad, justo lo que se pidio evitar.
  const canAccess = resource.state === "available" && resource.href !== null;

  return (
    <div className="flex items-start gap-4 rounded-xl border border-orion-navy-100 bg-white p-4 shadow-sm transition hover:border-orion-navy-400 hover:shadow-md">
      {/* Toda la zona de icono/titulo/descripcion es el enlace principal
          a la ficha - "Probar ejercicio" vive FUERA de este Link (como
          hermano, no anidado) para no generar un <a> dentro de otro
          <a>, invalido en HTML/React. */}
      <Link
        href={`/biblioteca/recursos-orion/play/${resource.id}`}
        className="flex min-w-0 flex-1 items-start gap-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400"
      >
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-orion-navy-100">
          <Icon className="h-6 w-6 text-orion-navy-700" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-orion-navy-900">{resource.title}</h3>
            <ResourceStateBadge state={resource.state} />
          </div>
          <p className="mt-0.5 text-sm text-orion-navy-500">{resource.description}</p>

          {resource.state === "partial" && (
            <p className="mt-2 text-xs text-orion-navy-400">
              Pendiente de completar su integración para poder usarse con normalidad.
            </p>
          )}
        </div>
      </Link>

      {canAccess && (
        <Link
          href={resource.href as string}
          className="mt-0.5 shrink-0 rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-semibold text-orion-navy-700 transition hover:bg-orion-navy-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400"
        >
          Probar ejercicio
        </Link>
      )}
    </div>
  );
}

export default function PlayResourcesClient({ resources }: { resources: EcosystemResource[] }) {
  const [query, setQuery] = useState("");
  const [stateFilter, setStateFilter] = useState<StateFilter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((r) => {
      const matchesQuery = !q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q);
      const matchesState = stateFilter === "all" || r.state === stateFilter;
      return matchesQuery && matchesState;
    });
  }, [resources, query, stateFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-orion-navy-100 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nombre o descripción"
          className="w-full rounded-lg border border-orion-navy-200 bg-white px-4 py-2 text-sm text-orion-navy-900 outline-none focus:border-orion-navy-500 focus:ring-2 focus:ring-orion-navy-200 lg:w-64 lg:shrink-0"
        />
        <div className="flex flex-wrap gap-2">
          {STATE_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStateFilter(f.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400 focus-visible:ring-offset-2 ${
                stateFilter === f.value
                  ? "bg-orion-navy-700 text-white"
                  : "bg-orion-navy-100 text-orion-navy-600 hover:bg-orion-navy-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs font-medium text-orion-navy-500">
        {filtered.length} de {resources.length} ejercicio{resources.length === 1 ? "" : "s"}
      </p>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-orion-navy-400">No hay ejercicios que coincidan con la búsqueda o el filtro.</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((resource) => (
            <ExerciseCard key={resource.id} resource={resource} />
          ))}
        </div>
      )}
    </div>
  );
}
