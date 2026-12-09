"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import type { PhysicalMaterialRow } from "@/lib/data/physicalMaterials";
import { useCloseOnSuccess } from "@/lib/useCloseOnSuccess";
import {
  MATERIAL_CATEGORY_VALUES,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_QUANTITY_STATUS_VALUES,
  MATERIAL_QUANTITY_STATUS_LABELS,
  isMaterialAvailableForUse,
  type MaterialCategory,
  type MaterialQuantityStatus,
} from "@/lib/validation/physicalMaterial";
import { createMaterial, type MaterialFormState } from "./actions";
import MaterialFields from "./MaterialFields";
import { ToolboxIcon } from "../BibliotecaIcons";
import { CREATE_ACTION_CLASSES } from "@/lib/ui/buttonStyles";

const initialState: MaterialFormState = { error: null, fieldErrors: null, success: false };

/** Columna real de la fila para cada estado de cantidad - único punto
 * de conversión camelCase (formulario) -> snake_case (fila de
 * Supabase). */
const QUANTITY_COLUMN: Record<MaterialQuantityStatus, keyof PhysicalMaterialRow> = {
  quantityAvailable: "quantity_available",
  quantityLoaned: "quantity_loaned",
  quantityInRepair: "quantity_in_repair",
  quantityOutOfService: "quantity_out_of_service",
};

type CategoryFilter = "all" | MaterialCategory;
type StatusFilter = "all" | MaterialQuantityStatus;

function CreateMaterialForm({ onCreated }: { onCreated: () => void }) {
  const [state, formAction, pending] = useActionState(createMaterial, initialState);
  const [open, setOpen] = useState(false);

  useCloseOnSuccess(state, () => {
    setOpen(false);
    onCreated();
  });

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`rounded-lg px-4 py-2 text-sm font-semibold ${CREATE_ACTION_CLASSES}`}
      >
        + Añadir material
      </button>
    );
  }

  return (
    <form
      action={formAction}
      className="w-full space-y-3 rounded-xl border border-orion-navy-200 bg-orion-navy-100/40 p-4"
    >
      <MaterialFields fieldErrors={state.fieldErrors} />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-orion-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? "Guardando…" : "Guardar material"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-medium text-orion-navy-700"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

function MaterialCard({ material, imageUrl }: { material: PhysicalMaterialRow; imageUrl?: string }) {
  const available = isMaterialAvailableForUse(material.quantity_available);
  return (
    <Link
      href={`/biblioteca/mis-materiales/${material.id}`}
      className="flex items-start gap-3 rounded-xl border border-orion-navy-100 bg-white p-4 shadow-sm transition hover:border-orion-navy-400 hover:shadow-md"
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- URL firmada privada, no aplica optimizacion de next/image
        <img src={imageUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orion-navy-100">
          <ToolboxIcon className="h-5 w-5 text-orion-navy-700" />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-orion-navy-900">{material.name}</p>
        <p className="mt-0.5 text-xs text-orion-navy-400">{MATERIAL_CATEGORY_LABELS[material.category as MaterialCategory] ?? material.category}</p>
      </div>
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${
          available ? "bg-orion-pistachio-200 text-orion-navy-700" : "bg-orion-navy-50 text-orion-navy-300"
        }`}
      >
        {available ? `${material.quantity_available} disponibles` : "Sin disponibles"}
      </span>
    </Link>
  );
}

export default function MisMaterialesClient({
  materials,
  imageUrls,
}: {
  materials: PhysicalMaterialRow[];
  imageUrls: Record<string, string>;
}) {
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const visibleMaterials = useMemo(() => {
    const term = search.trim().toLowerCase();
    return materials.filter((m) => {
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (statusFilter !== "all" && (m[QUANTITY_COLUMN[statusFilter]] as number) <= 0) return false;
      if (term === "") return true;
      const haystack = [m.name, m.description, m.manufacturer, m.model, m.reference, m.location]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [materials, search, categoryFilter, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border border-orion-navy-100 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, fabricante, ubicación…"
            className="min-w-[200px] flex-1 rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
          />
          <CreateMaterialForm onCreated={() => setConfirmation("Material añadido.")} />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
            className="rounded-full border border-orion-navy-200 bg-orion-navy-100 px-3 py-1 text-xs text-orion-navy-600"
          >
            <option value="all">Todas las categorías</option>
            {MATERIAL_CATEGORY_VALUES.map((c) => (
              <option key={c} value={c}>
                {MATERIAL_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="rounded-full border border-orion-navy-200 bg-orion-navy-100 px-3 py-1 text-xs text-orion-navy-600"
          >
            <option value="all">Cualquier estado</option>
            {MATERIAL_QUANTITY_STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {MATERIAL_QUANTITY_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {confirmation && <p className="rounded-lg bg-orion-pistachio-100 px-3 py-2 text-sm text-orion-navy-700">{confirmation}</p>}

      {visibleMaterials.length === 0 && (
        <p className="py-8 text-center text-sm text-orion-navy-400">
          {materials.length === 0 ? "Todavía no has añadido ningún material." : "Ningún material coincide con la búsqueda/filtros."}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {visibleMaterials.map((material) => (
          <MaterialCard
            key={material.id}
            material={material}
            imageUrl={material.image_path ? imageUrls[material.image_path] : undefined}
          />
        ))}
      </div>
    </div>
  );
}
