import type { Metadata } from "next";
import { Geist, Geist_Mono, IBM_Plex_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";

// Geist/Geist Mono se mantienen cargadas SIN CAMBIOS - 4 componentes de
// estimulos clinicos (HartClient/McDonaldClient/PanalesClient/
// OptotiposClient) referencian `var(--font-geist-sans)` por su nombre
// propio, no via `--font-sans` - cambiar que fuente carga esa variable
// alteraria el estimulo visual real que ve el paciente. `--font-sans`
// (la tipografia general del Portal) se repunta a Plex Sans en
// globals.css, una variable CSS totalmente distinta.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ORION Visual Lab Portal",
  description: "Portal profesional del ecosistema ORION Visual Lab",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${plexSans.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
