/**
 * Lista de los ultimos perfiles de atleta visitados (mas reciente
 * primero, maximo 5), guardada solo en localStorage del navegador —
 * nada de esto vive en Core. Solo se guardan datos ya visibles en
 * cualquier lista de Perfiles (nombre, ORION ID, programa), nada
 * sensible. Solo tiene sentido usado desde componentes cliente.
 */
const STORAGE_KEY = "orion-portal:last-visited-profile";
const MAX_ENTRIES = 5;

export interface LastVisitedProfile {
  athleteId: string;
  fullName: string;
  shortId: number;
  programLabel: string | null;
}

function isLastVisitedProfile(value: unknown): value is LastVisitedProfile {
  return !!value && typeof (value as LastVisitedProfile).athleteId === "string";
}

function readList(): LastVisitedProfile[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    // Formato anterior (un unico objeto, antes de esta lista de hasta 5) -
    // se descarta en vez de migrarse: es solo cache de UI, se reconstruye
    // sola con la siguiente visita a un perfil.
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isLastVisitedProfile);
  } catch {
    return [];
  }
}

function writeList(list: LastVisitedProfile[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // localStorage puede fallar (navegacion privada, cuota...) — no es critico.
  }
}

/**
 * Mueve este perfil a la cabeza de la lista (o lo inserta si es nuevo),
 * sin duplicados, recortando siempre a MAX_ENTRIES.
 */
export function saveLastVisitedProfile(profile: LastVisitedProfile) {
  const withoutCurrent = readList().filter((p) => p.athleteId !== profile.athleteId);
  writeList([profile, ...withoutCurrent].slice(0, MAX_ENTRIES));
}

export function getLastVisitedProfiles(): LastVisitedProfile[] {
  return readList();
}

/**
 * Retira un unico perfil de la lista (ya no existe o ya no es accesible,
 * ver LastVisitedProfileCard.tsx) - nunca borra el resto de perfiles
 * recientes.
 */
export function removeLastVisitedProfile(athleteId: string) {
  writeList(readList().filter((p) => p.athleteId !== athleteId));
}
