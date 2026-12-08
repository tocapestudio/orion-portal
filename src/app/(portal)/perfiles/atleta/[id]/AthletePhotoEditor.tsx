"use client";

import { useActionState, useRef, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import ProfilePhotoViewer from "@/components/perfiles/ProfilePhotoViewer";
import { useCloseOnSuccess } from "@/lib/useCloseOnSuccess";
import { updateAthletePhoto, type AthletePhotoFormState } from "./photoActions";

const initialState: AthletePhotoFormState = { error: null, success: false };

/**
 * Envuelve a ProfilePhotoViewer (sin modificarlo - sigue siendo el
 * visor de solo lectura, con su propio zoom a pantalla completa) con
 * un pequeño boton de editar en la esquina. Abre un dialogo minimo
 * para seleccionar/sustituir/eliminar la foto, con previsualizacion
 * LOCAL del archivo elegido (object URL, nunca se sube nada hasta
 * pulsar Guardar).
 *
 * Solo se renderiza para quien ya puede ver esta cabecera - layout.tsx
 * ya resolvio getAthleteById con el filtro de pertenencia real antes
 * de llegar aqui. El Server Action (photoActions.ts) vuelve a
 * comprobar la pertenencia por su cuenta: esta pantalla no es la unica
 * barrera de seguridad.
 *
 * El input de archivo real sigue siendo el que recibe el evento y el
 * que viaja dentro del <form> (sin el, no habria ningun "photo" en el
 * FormData que llegue a updateAthletePhoto) - solo se oculta
 * visualmente (`sr-only`, sigue en el DOM y es accesible) y se activa
 * via `fileInputRef.current.click()` desde un boton con el estilo del
 * Portal, en vez de depender del look nativo del input (que varia por
 * navegador/SO y no sigue el lenguaje visual de ORION).
 */
export default function AthletePhotoEditor({
  athleteId,
  src,
  size = 56,
}: {
  athleteId: string;
  src: string | null;
  size?: number;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(updateAthletePhoto, initialState);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Object URL creado/revocado en los propios manejadores de evento
  // (nunca en un efecto): tanto el cambio de archivo como el cierre son
  // ya una reaccion directa a una interaccion del usuario, no algo que
  // deba "sincronizarse" con un sistema externo en cada render.
  function handleFileChange(file: File | null) {
    setPreviewUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return file ? URL.createObjectURL(file) : null;
    });
    setPreviewFile(file);
  }

  function closeAndReset() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setOpen(false);
    setPreviewFile(null);
    setPreviewUrl(null);
    // El input nativo oculto conserva su propio valor por su cuenta
    // (no esta controlado por React) - sin esto, reabrir el dialogo tras
    // cancelar/guardar seguiria mostrando el archivo ya elegido en el
    // input real aunque la previsualizacion ya se haya limpiado.
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  // Ajusta el estado durante el render en vez de en un efecto (mismo
  // patron que GeneralForm.tsx) - cierra el dialogo y limpia la
  // previsualizacion en cuanto el guardado tiene exito.
  useCloseOnSuccess(state, closeAndReset);

  return (
    <div className="relative shrink-0">
      <ProfilePhotoViewer src={src} size={size} />
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Cambiar fotografía"
        title="Cambiar fotografía"
        className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-white bg-orion-navy-700 text-white hover:bg-orion-navy-600"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3 w-3"
        >
          <path d="M4 20h16" />
          <path d="M14.5 4.5 18 8l-9 9H6v-3Z" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeAndReset}>
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <p className="mb-3 text-sm font-semibold text-orion-navy-900">Fotografía de perfil</p>

            <form action={formAction} className="space-y-3">
              <input type="hidden" name="athlete_id" value={athleteId} />

              <div className="flex items-center justify-center">
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- previsualizacion local (object URL), no aplica optimizacion de next/image
                  <img src={previewUrl} alt="" className="h-28 w-28 rounded-full object-cover" />
                ) : (
                  <Avatar src={src} size={112} />
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-orion-navy-200 bg-white px-4 py-2 text-sm font-semibold text-orion-navy-700 transition hover:border-orion-navy-400 hover:bg-orion-navy-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orion-navy-400 focus-visible:ring-offset-2"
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
                {previewFile ? "Cambiar archivo seleccionado" : "Seleccionar archivo"}
              </button>
              {previewFile && (
                <p className="truncate text-xs text-orion-navy-500" title={previewFile.name}>
                  {previewFile.name}
                </p>
              )}
              <p className="text-xs text-orion-navy-400">JPEG, PNG o WebP, máximo 5 MB.</p>

              {state.error && <p className="text-sm text-red-600">{state.error}</p>}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="submit"
                  disabled={pending || !previewFile}
                  className="rounded-lg bg-orion-navy-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {pending ? "Guardando…" : "Guardar"}
                </button>
                {src && (
                  <button
                    type="submit"
                    name="remove_photo"
                    value="1"
                    disabled={pending}
                    className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-medium text-orion-navy-700 disabled:opacity-60"
                  >
                    Quitar foto
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeAndReset}
                  className="rounded-lg border border-orion-navy-200 px-4 py-2 text-sm font-medium text-orion-navy-700"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
