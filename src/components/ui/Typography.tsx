"use client";

import type { ComponentPropsWithoutRef, ElementType } from "react";
import { usePageTitleRegistration } from "@/components/layout/SectionTitle";

/**
 * Sistema tipografico compartido de ORION Portal (identidad visual
 * 2.0, Fase 1) - 3 componentes de presentacion, sin logica propia mas
 * alla de la registracion de PageTitle (ver SectionTitle.tsx). Ninguno
 * fija font-family a mano: heredan Space Grotesk (h1/h2/h3, regla
 * global en globals.css) o IBM Plex Sans (p, --font-sans en body) segun
 * la etiqueta que rendericen. className se añade DESPUES de las clases
 * propias para que una clase en conflicto del llamador pueda pisarlas
 * cuando este justificado (mismo criterio que el resto de componentes
 * de este Portal).
 *
 * Fase 1: estos componentes todavia no se usan en ninguna pagina real
 * - quedan preparados para una adopcion progresiva posterior, sin
 * tocar ningun titulo existente.
 */

/**
 * Tamaño SIEMPRE excluyente (nunca se concatenan las dos variantes en
 * el mismo className) - evita cualquier conflicto de utilidades de
 * Tailwind compitiendo en el mismo breakpoint, sin depender de ninguna
 * libreria de merge de clases. "default" es la escala oficial fija
 * (30px en todos los anchos); "responsive-sm" es la excepcion
 * explicita para casos que ya tenian un tamaño reducido en movil antes
 * de adoptar PageTitle (ver el saludo de Inicio) - nunca el
 * comportamiento por defecto.
 */
const PAGE_TITLE_SIZES = {
  default: "text-3xl",
  "responsive-sm": "text-2xl sm:text-3xl",
} as const;

/**
 * El UNICO <h1> real de una pagina - nunca acepta otra etiqueta
 * (a diferencia de DetailTitle/SectionLabel). Al montarse, se
 * registra en PageTitleProvider para que SectionTitle (en el Header)
 * pase a H2 automaticamente - sin ninguna lista de rutas.
 */
export function PageTitle({
  size = "default",
  className = "",
  ...props
}: ComponentPropsWithoutRef<"h1"> & { size?: keyof typeof PAGE_TITLE_SIZES }) {
  usePageTitleRegistration();
  return (
    <h1
      className={`${PAGE_TITLE_SIZES[size]} font-bold text-orion-navy-900 ${className}`}
      {...props}
    />
  );
}

/**
 * Titulo de una pantalla de detalle/sub-pantalla - NUNCA se registra
 * como PageTitle (una pagina puede tener varios DetailTitle, o uno
 * sirviendo de unico encabezado real cuando no hay PageTitle). `as`
 * decide el nivel semantico correcto segun el contexto de cada pagina
 * (h2 por defecto; h3 si ya existe un h2 por encima en esa pantalla).
 */
export function DetailTitle({
  as = "h2",
  className = "",
  ...props
}: ComponentPropsWithoutRef<"h2"> & { as?: "h1" | "h2" | "h3" }) {
  const Tag: ElementType = as;
  return <Tag className={`text-lg font-semibold text-orion-navy-900 ${className}`} {...props} />;
}

/**
 * Etiqueta de sección pequeña en mayusculas - color unico aprobado
 * (navy-500), converge las 3 variantes encontradas en la auditoria de
 * identidad visual (navy-400/-500/texto de 11px). `as="p"` por
 * defecto: la mayoria de sus usos actuales son agrupadores visuales
 * dentro de una pantalla que ya tiene su propio H1/H2 real, no una
 * jerarquia de documento nueva - usar as="h2"/"h3" solo cuando sea
 * genuinamente el unico encabezado de ese bloque.
 */
export function SectionLabel({
  as = "p",
  className = "",
  ...props
}: ComponentPropsWithoutRef<"p"> & { as?: "p" | "h2" | "h3" }) {
  const Tag: ElementType = as;
  return (
    <Tag
      className={`text-xs font-semibold uppercase tracking-wide text-orion-navy-500 ${className}`}
      {...props}
    />
  );
}
