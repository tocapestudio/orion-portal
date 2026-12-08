"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Avatar from "@/components/ui/Avatar";
import {
  getLastVisitedProfiles,
  removeLastVisitedProfile,
} from "@/lib/lastVisitedProfile";
import {
  getLastVisitedProfilesIfAccessible,
  type LastVisitedProfileResult,
} from "@/app/(portal)/perfiles/actions";

/**
 * Bloque pequeño y discreto — no se muestra nada hasta confirmar (en el
 * servidor, respetando RLS) cuales de los hasta 5 perfiles guardados en
 * localStorage siguen existiendo y siguen siendo accesibles. Nunca abre
 * un perfil solo, solo deja cada tarjeta a un clic.
 *
 * "dismissed" es estado de React puro (no se guarda en ningun sitio): al
 * volver a entrar en /perfiles el componente se monta de cero y la
 * seccion reaparece por defecto - ocultarla con la X es solo para esta
 * visita, nunca borra la lista real de perfiles recientes.
 *
 * "loaded" evita el flash de "todavia no has visitado ningun perfil"
 * mientras se resuelve la comprobacion de accesibilidad real: no se
 * renderiza nada (ni la lista ni el estado vacio) hasta saber el
 * resultado definitivo, igual que hacia la version de un solo perfil.
 *
 * Vive como columna lateral NORMAL del grid de perfiles/page.tsx (no como
 * insignia en una esquina via position:absolute), sin tocar la
 * distribucion de columnas de la pagina (eso sigue fijo en
 * perfiles/page.tsx, sin cambios). Sin margen superior propio a partir de
 * `lg:` (`lg:mt-0`): como ese grid no define filas explicitas, las 2
 * columnas comparten la misma fila implicita y `items-start` (ya en
 * perfiles/page.tsx) alinea a cada una contra el inicio de esa fila - sin
 * margen aqui, esta tarjeta arranca exactamente a la misma altura que la
 * cuadricula de PRISMA/KERATOS/AVANZA, la primera cosa que hay en la
 * columna izquierda. `mt-6` se mantiene SOLO por debajo de `lg:` (movil,
 * donde las columnas se apilan en una sola): ahi la tarjeta queda despues
 * del listado completo de perfiles, y necesita separacion propia para no
 * quedar pegada a el.
 */
export default function LastVisitedProfileCard() {
  const [profiles, setProfiles] = useState<LastVisitedProfileResult[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Lee localStorage dentro del efecto (nunca en el render/SSR, donde
    // "window" no existe) y solo actualiza estado dentro del .then() —
    // nunca de forma sincrona en el cuerpo del efecto.
    const cached = getLastVisitedProfiles();
    getLastVisitedProfilesIfAccessible(cached.map((p) => p.athleteId)).then((fresh) => {
      const freshIds = new Set(fresh.map((p) => p.athleteId));
      for (const cachedProfile of cached) {
        if (!freshIds.has(cachedProfile.athleteId)) {
          removeLastVisitedProfile(cachedProfile.athleteId);
        }
      }
      setProfiles(fresh);
      setLoaded(true);
    });
  }, []);

  if (!loaded || dismissed) return null;

  return (
    <div className="mt-6 rounded-lg border border-orion-navy-100 bg-white p-3 shadow-sm lg:mt-0">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-orion-navy-400">
          Últimos perfiles vistos
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Ocultar últimos perfiles vistos"
          className="shrink-0 cursor-pointer rounded-full p-1 text-orion-navy-400 hover:bg-orion-navy-100 hover:text-orion-navy-700"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="h-3 w-3"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {profiles.length === 0 ? (
        <p className="mt-2 text-xs leading-snug text-orion-navy-400">
          Todavía no has visitado ningún perfil.
        </p>
      ) : (
        <div className="mt-2 space-y-1">
          {profiles.map((profile) => {
            const fullLabel = `${profile.fullName} · ORION ID #${profile.shortId}${
              profile.programLabel ? ` · ${profile.programLabel.toUpperCase()}` : ""
            }`;
            return (
              <Link
                key={profile.athleteId}
                href={`/perfiles/atleta/${profile.athleteId}`}
                title={fullLabel}
                className="flex items-center gap-2 rounded-md p-1.5 transition-colors hover:bg-orion-navy-100/50"
              >
                <Avatar src={profile.profileImage} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold leading-snug text-orion-navy-900">
                    {profile.fullName}
                  </p>
                  <p className="text-[11px] leading-snug text-orion-navy-500">
                    ORION ID #{profile.shortId}
                    {profile.programLabel && <> · {profile.programLabel.toUpperCase()}</>}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
