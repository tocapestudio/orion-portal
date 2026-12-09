"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { useCloseOnSuccess } from "@/lib/useCloseOnSuccess";
import type { PhysicalMaterialRow } from "@/lib/data/physicalMaterials";
import {
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_QUANTITY_STATUS_LABELS,
  isMaterialAvailableForUse,
  type MaterialCategory,
} from "@/lib/validation/physicalMaterial";
import { updateMaterial, deleteMaterial, type MaterialFormState } from "../actions";
import MaterialFields from "../MaterialFields";
import { SectionLabel } from "@/components/ui/Typography";

const initialState: MaterialFormState = { error: null, fieldErrors: null, success: false };

function ReadOnlyView({ material, imageUrl }: { material: PhysicalMaterialRow; imageUrl: string | null }) {
  const available = isMaterialAvailableForUse(material.quantity_available);
  return (
    <div className="space-y-4 rounded-xl border border-orion-navy-100 bg-white p-5">
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- URL firmada privada, no aplica optimizacion de next/image
        <img src={imageUrl} alt="" className="h-40 w-40 rounded-lg border border-orion-navy-200 object-cover" />
      )}

      <section className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <SectionLabel as="h2">Categoría</SectionLabel>
          <p className="mt-1 text-orion-navy-800">
            {MATERIAL_CATEGORY_LABELS[material.category as MaterialCategory] ?? material.category}
          </p>
        </div>
        <div>
          <SectionLabel as="h2">Ubicación</SectionLabel>
          <p className="mt-1 text-orion-navy-800">{material.location || "—"}</p>
        </div>
        {material.manufacturer && (
          <div>
            <SectionLabel as="h2">Fabricante</SectionLabel>
            <p className="mt-1 text-orion-navy-800">{material.manufacturer}</p>
          </div>
        )}
        {material.model && (
          <div>
            <SectionLabel as="h2">Modelo</SectionLabel>
            <p className="mt-1 text-orion-navy-800">{material.model}</p>
          </div>
        )}
        {material.reference && (
          <div>
            <SectionLabel as="h2">Referencia</SectionLabel>
            <p className="mt-1 text-orion-navy-800">{material.reference}</p>
          </div>
        )}
      </section>

      {material.description && (
        <section>
          <SectionLabel as="h2">Descripción</SectionLabel>
          <p className="mt-1 text-sm text-orion-navy-800">{material.description}</p>
        </section>
      )}

      {material.observations && (
        <section>
          <SectionLabel as="h2">Observaciones</SectionLabel>
          <p className="mt-1 text-sm text-orion-navy-800">{material.observations}</p>
        </section>
      )}

      <section>
        <SectionLabel as="h2">Cantidad por estado</SectionLabel>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-lg bg-orion-navy-100/40 p-2 text-center">
            <p className="text-lg font-semibold text-orion-navy-900">{material.quantity_available}</p>
            <p className="text-xs text-orion-navy-500">{MATERIAL_QUANTITY_STATUS_LABELS.quantityAvailable}</p>
          </div>
          <div className="rounded-lg bg-orion-navy-100/40 p-2 text-center">
            <p className="text-lg font-semibold text-orion-navy-900">{material.quantity_loaned}</p>
            <p className="text-xs text-orion-navy-500">{MATERIAL_QUANTITY_STATUS_LABELS.quantityLoaned}</p>
          </div>
          <div className="rounded-lg bg-orion-navy-100/40 p-2 text-center">
            <p className="text-lg font-semibold text-orion-navy-900">{material.quantity_in_repair}</p>
            <p className="text-xs text-orion-navy-500">{MATERIAL_QUANTITY_STATUS_LABELS.quantityInRepair}</p>
          </div>
          <div className="rounded-lg bg-orion-navy-100/40 p-2 text-center">
            <p className="text-lg font-semibold text-orion-navy-900">{material.quantity_out_of_service}</p>
            <p className="text-xs text-orion-navy-500">{MATERIAL_QUANTITY_STATUS_LABELS.quantityOutOfService}</p>
          </div>
        </div>
        <p className="mt-2 text-sm text-orion-navy-700">
          Total: <span className="font-semibold">{material.total_quantity}</span> unidades
          {!available && <span className="ml-2 text-xs text-orion-navy-400">(sin unidades disponibles para usar)</span>}
        </p>
      </section>
    </div>
  );
}

export default function MaterialDetailClient({
  material,
  imageUrl,
}: {
  material: PhysicalMaterialRow;
  imageUrl: string | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(updateMaterial, initialState);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, startDeleting] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useCloseOnSuccess(state, () => {
    setEditing(false);
    setConfirmation("Cambios guardados.");
    router.refresh();
  });

  if (editing) {
    return (
      <form action={formAction} className="space-y-3 rounded-xl border border-orion-navy-200 bg-orion-navy-100/40 p-4">
        <input type="hidden" name="id" value={material.id} />
        <MaterialFields
          defaults={{
            name: material.name,
            description: material.description ?? "",
            category: material.category,
            manufacturer: material.manufacturer ?? "",
            model: material.model ?? "",
            reference: material.reference ?? "",
            location: material.location ?? "",
            observations: material.observations ?? "",
            quantityAvailable: material.quantity_available,
            quantityLoaned: material.quantity_loaned,
            quantityInRepair: material.quantity_in_repair,
            quantityOutOfService: material.quantity_out_of_service,
          }}
          fieldErrors={state.fieldErrors}
          currentImageUrl={imageUrl}
        />
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-orion-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? "Guardando…" : "Guardar cambios"}
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-medium text-orion-navy-700"
          >
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      {confirmation && <p className="rounded-lg bg-orion-pistachio-100 px-3 py-2 text-sm text-orion-navy-700">{confirmation}</p>}
      <ReadOnlyView material={material} imageUrl={imageUrl} />

      {confirmingDelete ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-orion-navy-700">¿Eliminar este material definitivamente? No se puede deshacer.</span>
          <button
            type="button"
            disabled={deleting}
            onClick={() =>
              startDeleting(async () => {
                const result = await deleteMaterial(material.id);
                if (result.error) {
                  setDeleteError(result.error);
                  return;
                }
                router.push("/biblioteca/mis-materiales");
              })
            }
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {deleting ? "Eliminando…" : "Eliminar definitivamente"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(false)}
            className="rounded-lg border border-orion-navy-200 px-3 py-1.5 text-xs font-medium text-orion-navy-700"
          >
            Cancelar
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-orion-navy-700 hover:bg-orion-navy-100"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            Eliminar
          </button>
        </div>
      )}
      {deleteError && <p className="text-xs text-red-600">{deleteError}</p>}
    </div>
  );
}
