"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/nav";

/**
 * Coordina la jerarquia H1 entre SectionTitle (siempre presente, en el
 * Header) y PageTitle (opcional, ver Typography.tsx) - SIN ninguna
 * lista de rutas ni logica basada en pathname: cada PageTitle montado
 * se registra aqui; SectionTitle solo mira si el contador es > 0.
 *
 * Dos contextos separados a proposito:
 * - PageTitleRegistryContext expone register/unregister, memoizados
 *   UNA sola vez (sin dependencias) - su identidad nunca cambia, asi
 *   el efecto de PageTitle (mas abajo) nunca se re-sincroniza por error
 *   cuando OTRO PageTitle de la app se monta/desmonta.
 * - PageTitleFlagContext expone solo el booleano ya derivado
 *   (count > 0), que SI cambia cuando corresponde - es el unico que
 *   necesita volver a renderizar a SectionTitle.
 * Separarlos evita que un cambio en el booleano (deseado en
 * SectionTitle) se filtre como un cambio de identidad en
 * register/unregister (no deseado en PageTitle).
 */
interface PageTitleRegistry {
  register: () => void;
  unregister: () => void;
}

const PageTitleRegistryContext = createContext<PageTitleRegistry | null>(null);
const PageTitleFlagContext = createContext(false);

/**
 * Contador, no booleano: en una transicion de ruta, el PageTitle de la
 * pagina anterior puede desmontarse antes o despues de que se monte el
 * de la pagina siguiente (orden no garantizado por React) - un
 * contador es correcto en cualquiera de los dos ordenes (incrementos/
 * decrementos siempre simetricos por cada montaje real), un booleano
 * "ultimo en escribir gana" no lo seria. React Strict Mode (monta ->
 * desmonta -> vuelve a montar en desarrollo) tambien queda cubierto
 * sin ningun caso especial: cada ciclo completo deja el contador
 * exactamente donde estaba.
 */
export function PageTitleProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0);

  const registry = useMemo<PageTitleRegistry>(
    () => ({
      register: () => setCount((c) => c + 1),
      unregister: () => setCount((c) => Math.max(0, c - 1)),
    }),
    []
  );

  return (
    <PageTitleRegistryContext.Provider value={registry}>
      <PageTitleFlagContext.Provider value={count > 0}>{children}</PageTitleFlagContext.Provider>
    </PageTitleRegistryContext.Provider>
  );
}

/**
 * Usado EXCLUSIVAMENTE por PageTitle (Typography.tsx) - se registra al
 * montar y se desregistra al desmontar, vía la cleanup function del
 * propio efecto (nunca manualmente en otro punto). Si por lo que fuera
 * se usara fuera de un PageTitleProvider (no debería ocurrir: el
 * Provider envuelve todo el Portal en layout.tsx), no hace nada en vez
 * de fallar.
 */
export function usePageTitleRegistration() {
  const registry = useContext(PageTitleRegistryContext);
  useEffect(() => {
    if (!registry) return;
    registry.register();
    return () => registry.unregister();
  }, [registry]);
}

function useHasPageTitle(): boolean {
  return useContext(PageTitleFlagContext);
}

/**
 * Titulo de seccion en el header, derivado de la ruta actual - asi el
 * Header (server component, con el contador de chats) no necesita que
 * cada pagina le pase el titulo manualmente.
 *
 * Jerarquia H1 (identidad visual 2.0, Fase 1): si ninguna pagina
 * registro un PageTitle propio, este es el UNICO H1 real de la pagina
 * y se mantiene como tal. Si una pagina ya registro el suyo (ver
 * PageTitle en Typography.tsx), este pasa a H2 - la clase visual NO
 * cambia en ningun caso, solo el nombre de la etiqueta.
 */
export default function SectionTitle() {
  const pathname = usePathname();
  const current = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );
  const hasPageTitle = useHasPageTitle();
  const Tag = hasPageTitle ? "h2" : "h1";

  return (
    <Tag className="text-sm font-semibold uppercase tracking-wide text-orion-navy-900">
      {current?.label ?? ""}
    </Tag>
  );
}
