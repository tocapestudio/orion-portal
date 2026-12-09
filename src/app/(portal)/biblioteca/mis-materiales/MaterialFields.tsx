"use client";

import { useEffect, useRef, useState } from "react";
import {
  MATERIAL_CATEGORY_VALUES,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_QUANTITY_STATUS_VALUES,
  MATERIAL_QUANTITY_STATUS_LABELS,
} from "@/lib/validation/physicalMaterial";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-red-600">{message}</p>;
}

export interface MaterialFieldsDefaults {
  name?: string;
  description?: string;
  category?: string;
  manufacturer?: string;
  model?: string;
  reference?: string;
  location?: string;
  observations?: string;
  quantityAvailable?: number;
  quantityLoaned?: number;
  quantityInRepair?: number;
  quantityOutOfService?: number;
}

/**
 * Campos compartidos del formulario de material (datos generales +
 * cantidad por estado + imagen) - usado tanto en la creación como en
 * la edición, mismo criterio que FichaFields/SessionFields.
 * `total_quantity` NUNCA aparece como campo - es una columna GENERATED
 * en Postgres, nunca se envía desde el formulario.
 */
export default function MaterialFields({
  defaults,
  fieldErrors,
  currentImageUrl,
}: {
  defaults?: MaterialFieldsDefaults;
  fieldErrors: Record<string, string> | null;
  /** URL firmada de la imagen YA guardada (solo en edición) - para
   * previsualizar antes de subir una nueva. Nunca se envía al
   * servidor, es puramente de presentación. */
  currentImageUrl?: string | null;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // A diferencia de AthletePhotoEditor.tsx, este componente no controla
  // su propio cierre (CreateMaterialForm/MaterialDetailClient lo
  // desmontan directamente al cancelar) - por eso la revocación final
  // vive en la limpieza de un efecto (no hay un "closeAndReset" propio
  // que la dispare). El ref evita que la limpieza use un previewUrl
  // obsoleto si el valor cambió varias veces entre renders.
  const previewUrlRef = useRef<string | null>(null);
  useEffect(() => {
    previewUrlRef.current = previewUrl;
  }, [previewUrl]);
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  function handleFileChange(file: File | null) {
    setPreviewUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return file ? URL.createObjectURL(file) : null;
    });
    setPreviewFile(file);
  }

  return (
    <>
      <div>
        <input
          name="name"
          placeholder="Nombre del material"
          defaultValue={defaults?.name ?? ""}
          required
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        />
        <FieldError message={fieldErrors?.name} />
      </div>

      <div>
        <select
          name="category"
          defaultValue={defaults?.category ?? ""}
          required
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        >
          <option value="" disabled>
            Selecciona una categoría…
          </option>
          {MATERIAL_CATEGORY_VALUES.map((c) => (
            <option key={c} value={c}>
              {MATERIAL_CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
        <FieldError message={fieldErrors?.category} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <input
          name="manufacturer"
          placeholder="Fabricante (opcional)"
          defaultValue={defaults?.manufacturer ?? ""}
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        />
        <input
          name="model"
          placeholder="Modelo (opcional)"
          defaultValue={defaults?.model ?? ""}
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        />
        <input
          name="reference"
          placeholder="Referencia (opcional)"
          defaultValue={defaults?.reference ?? ""}
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        />
      </div>

      <input
        name="location"
        placeholder="Ubicación (opcional)"
        defaultValue={defaults?.location ?? ""}
        className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
      />

      <textarea
        name="description"
        placeholder="Descripción (opcional)"
        rows={2}
        defaultValue={defaults?.description ?? ""}
        className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
      />

      <textarea
        name="observations"
        placeholder="Observaciones (opcional)"
        rows={2}
        defaultValue={defaults?.observations ?? ""}
        className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
      />

      <div className="space-y-2">
        <p className="text-sm font-medium text-orion-navy-700">Cantidad por estado</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MATERIAL_QUANTITY_STATUS_VALUES.map((status) => (
            <label key={status} className="flex flex-col gap-1 text-xs text-orion-navy-500">
              {MATERIAL_QUANTITY_STATUS_LABELS[status]}
              <input
                type="number"
                min={0}
                step={1}
                name={status}
                defaultValue={defaults?.[status] ?? 0}
                className="w-full rounded-lg border border-orion-navy-200 px-2 py-1 text-sm"
              />
              <FieldError message={fieldErrors?.[status]} />
            </label>
          ))}
        </div>
        <p className="text-xs text-orion-navy-400">
          El total se calcula automáticamente como la suma de las 4 cantidades.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium text-orion-navy-700">Imagen (opcional)</p>

        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- previsualizacion local (object URL), no aplica optimizacion de next/image
          <img src={previewUrl} alt="" className="h-24 w-24 rounded-lg border border-orion-navy-200 object-cover" />
        ) : (
          currentImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- URL firmada privada, no aplica optimizacion de next/image
            <img src={currentImageUrl} alt="" className="h-24 w-24 rounded-lg border border-orion-navy-200 object-cover" />
          )
        )}

        <input
          ref={fileInputRef}
          type="file"
          name="image"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
          className="sr-only"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-2 rounded-lg border border-orion-navy-200 bg-white px-4 py-2 text-sm font-semibold text-orion-navy-700 transition hover:border-orion-navy-400 hover:bg-orion-navy-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400 focus-visible:ring-offset-2"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-5-5L5 21" />
          </svg>
          {previewFile ? "Cambiar imagen seleccionada" : "Seleccionar imagen"}
        </button>
        {previewFile && (
          <p className="truncate text-xs text-orion-navy-500" title={previewFile.name}>
            {previewFile.name}
          </p>
        )}
        <p className="text-xs text-orion-navy-400">JPEG, PNG o WebP, máximo 5 MB.</p>

        {currentImageUrl && !previewFile && (
          <label className="flex items-center gap-2 text-xs text-orion-navy-500">
            <input type="checkbox" name="removeImage" className="h-4 w-4 rounded border-orion-navy-300" />
            Quitar imagen actual
          </label>
        )}
      </div>
    </>
  );
}
