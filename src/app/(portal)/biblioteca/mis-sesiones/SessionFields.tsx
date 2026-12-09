"use client";

import { SESSION_PROGRAM_VALUES } from "@/lib/validation/sessionContent";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs text-red-600">{message}</p>;
}

export interface SessionGeneralValues {
  title: string;
  description: string;
  program: string; // "" | SessionProgram, controlado como string de <select>
  estimatedDurationMinutes: string; // controlado como string de <input type="number">
  observations: string;
}

/**
 * Datos generales de una sesión (nombre/descripción/programa/duración
 * estimada/observaciones) - mismo criterio que FichaFields: campos
 * compartidos entre creación y edición. A diferencia de FichaFields
 * (no controlado salvo `steps`), aquí TODO es controlado porque
 * SessionEditorForm necesita el valor en cada tecleo para construir
 * SessionFormValues al guardar (no hay <form action={...}> con
 * FormData - el payload completo, con bloques/elementos anidados, se
 * construye en memoria).
 */
export default function SessionFields({
  values,
  onChange,
  fieldErrors,
}: {
  values: SessionGeneralValues;
  onChange: (values: SessionGeneralValues) => void;
  fieldErrors: Record<string, string> | null;
}) {
  return (
    <>
      <div>
        <input
          value={values.title}
          onChange={(e) => onChange({ ...values, title: e.target.value })}
          placeholder="Nombre de la sesión"
          required
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        />
        <FieldError message={fieldErrors?.title} />
      </div>

      <div>
        <textarea
          value={values.description}
          onChange={(e) => onChange({ ...values, description: e.target.value })}
          placeholder="Descripción (opcional)"
          rows={2}
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        />
        <FieldError message={fieldErrors?.description} />
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <select
            value={values.program}
            onChange={(e) => onChange({ ...values, program: e.target.value })}
            className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
          >
            <option value="">Sin programa</option>
            {SESSION_PROGRAM_VALUES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <FieldError message={fieldErrors?.program} />
        </div>
        <div className="flex-1">
          <input
            type="number"
            min={1}
            value={values.estimatedDurationMinutes}
            onChange={(e) => onChange({ ...values, estimatedDurationMinutes: e.target.value })}
            placeholder="Duración estimada (min)"
            className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
          />
          <FieldError message={fieldErrors?.estimatedDurationMinutes} />
        </div>
      </div>

      <div>
        <textarea
          value={values.observations}
          onChange={(e) => onChange({ ...values, observations: e.target.value })}
          placeholder="Observaciones generales (opcional)"
          rows={2}
          className="w-full rounded-lg border border-orion-navy-200 px-3 py-2 text-sm"
        />
        <FieldError message={fieldErrors?.observations} />
      </div>
    </>
  );
}
