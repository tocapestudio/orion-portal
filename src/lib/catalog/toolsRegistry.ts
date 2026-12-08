/**
 * Registro descriptivo de ORION Tools - 6 herramientas reales,
 * confirmadas en la auditoria previa, ninguna depende de
 * core.activity_catalog (son herramientas independientes, no
 * actividades de sesion - confirmado por auditoria: ninguna fila de
 * activity_catalog corresponde a ninguna de estas 6).
 *
 * A diferencia de playRegistry.ts, aqui SI fue posible una
 * comprobacion en TIEMPO DE COMPILACION: cada lista de parametros se
 * construye como un objeto `Record<Exclude<keyof XConfig, "schemaVersion">, true>`
 * - TypeScript exige (vía comprobacion de exceso/falta de propiedades)
 * que el objeto tenga EXACTAMENTE esas claves, ni una de mas ni una de
 * menos. Si la interfaz real cambia un campo (se añade, se quita o se
 * renombra), este archivo deja de compilar hasta que se actualice -
 * mismo objetivo que el "keyof" pedido, simplemente expresado con un
 * tipo Record en lugar de una tupla de claves (TypeScript no permite
 * derivar un ARRAY de claves literales directamente de un tipo, solo
 * comprobar que un objeto las tenga todas).
 */

// Rutas relativas a proposito (no el alias @/) - mismo motivo que
// playRegistry.ts: resolucion nativa por node --test. Son imports de
// SOLO TIPO (`import type`), asi que no exigen la extension .ts
// explicita (esa exigencia es solo para imports de VALOR que node deba
// ejecutar - ver playAttemptCore.ts).
import type { HartCardConfig } from "../../components/visualLabTools/cartas/hart/hartConfig";
import type { McDonaldCardConfig } from "../../components/visualLabTools/cartas/mcdonald/mcdonaldConfig";
import type { PanalesCardConfig } from "../../components/visualLabTools/cartas/panales/panalesConfig";
import type { TimingConfig, WorkAreaConfig } from "../../components/visualLabTools/oculomotor/oculomotorConfig";
import type { AgudezaConfig } from "../../components/visualLabTools/optotipos/optotiposConfig";
import type { StimulusGeneratorConfig } from "../../components/visualLabTools/stimulusGenerator/stimulusConfig";
import type { EcosystemResourceDefinition, ConfigParamDescriptor } from "./ecosystemTypes.ts";

/** `schemaVersion` existe en Hart/McDonald/Panales (marcador interno de
 * version de esquema, no un parametro que el profesional configure) -
 * se excluye a proposito de la lista mostrada, igual en los 3 casos. */
const HART_PARAM_KEYS: Record<Exclude<keyof HartCardConfig, "schemaVersion">, true> = {
  rows: true,
  columns: true,
  content: true,
  colorMode: true,
  redHex: true,
  greenHex: true,
  presentation: true,
  size: true,
};

const MCDONALD_PARAM_KEYS: Record<Exclude<keyof McDonaldCardConfig, "schemaVersion">, true> = {
  ringCount: true,
  content: true,
  colorMode: true,
  redHex: true,
  greenHex: true,
  charSize: true,
  cardSize: true,
  charSizeMode: true,
  motionMode: true,
  rotationDirection: true,
  rotationSpeedRpm: true,
};

const PANALES_PARAM_KEYS: Record<Exclude<keyof PanalesCardConfig, "schemaVersion">, true> = {
  rows: true,
  columns: true,
  cellSize: true,
  redHex: true,
  blueHex: true,
};

/** Oculomotricidad no tiene una unica interfaz "OculomotorConfig" -
 * combina TimingConfig (temporizacion) + WorkAreaConfig (area de
 * trabajo), ambas exportadas. Se listan ambas uniones de claves. */
const OCULOMOTOR_TIMING_PARAM_KEYS: Record<keyof TimingConfig, true> = {
  mode: true,
  valueMs: true,
  preset: true,
  minMs: true,
  maxMs: true,
};
const OCULOMOTOR_WORKAREA_PARAM_KEYS: Record<keyof WorkAreaConfig, true> = {
  mode: true,
  amplitudePercent: true,
};

/** Optotipos tiene 7 sub-pruebas, cada una con su propia interfaz de
 * configuracion (AgudezaConfig/CirculoHorarioConfig/FijacionConfig/...)
 * - esta primera fase del catalogo solo deriva de AgudezaConfig (la
 * prueba principal de agudeza visual, la que da nombre a la
 * herramienta). Las otras 6 sub-pruebas quedan fuera de esta fase a
 * proposito - simplificacion documentada, no un dato inventado. */
const OPTOTIPOS_AGUDEZA_PARAM_KEYS: Record<keyof AgudezaConfig, true> = {
  targetDecimal: true,
  symbolType: true,
  blockIndex: true,
  viewingDistanceCm: true,
  rojoVerdeEnabled: true,
};

const STIMULUS_GENERATOR_PARAM_KEYS: Record<keyof StimulusGeneratorConfig, true> = {
  categories: true,
  size: true,
  intervalMode: true,
  intervalMs: true,
  intervalMinMs: true,
  intervalMaxMs: true,
  transitionMode: true,
};

function toDescriptors(keys: Record<string, true>, types: Record<string, string>): ConfigParamDescriptor[] {
  return Object.keys(keys).map((name) => ({ name, type: types[name] ?? "valor" }));
}

export const TOOLS_REGISTRY: EcosystemResourceDefinition[] = [
  {
    id: "cartas-hart",
    moduleId: "tools",
    category: "tool",
    title: "Cartas de Hart",
    description: "Cuadricula de letras/numeros para entrenamiento de lectura cercana y lejana.",
    href: "/visual-lab/tools/cartas/hart",
    activityCatalogName: null,
    declaredState: "available",
    configParams: toDescriptors(HART_PARAM_KEYS, {
      rows: "número", columns: "número", content: "'letters' | 'numbers' | 'mixed'",
      colorMode: "'neutral' | 'monochromeRed' | 'monochromeGreen' | 'redGreen'",
      redHex: "color", greenHex: "color", presentation: "'near' | 'far'", size: "'sm' | 'md' | 'lg'",
    }),
  },
  {
    id: "cartas-mcdonald",
    moduleId: "tools",
    category: "tool",
    title: "Cartas de McDonald",
    description: "Anillos concentricos de estimulos, con rotacion configurable, para oculomotricidad/acomodacion.",
    href: "/visual-lab/tools/cartas/mcdonald",
    activityCatalogName: null,
    declaredState: "available",
    configParams: toDescriptors(MCDONALD_PARAM_KEYS, {
      ringCount: "número", content: "'letters' | 'numbers' | 'mixed'",
      colorMode: "'neutral' | 'monochromeRed' | 'monochromeGreen' | 'redGreen'",
      redHex: "color", greenHex: "color", charSize: "'xs' | 'sm' | 'md' | 'lg' | 'xl'",
      cardSize: "'sm' | 'md' | 'lg'", charSizeMode: "'uniform' | 'progressive'",
      motionMode: "'static' | 'dynamic'", rotationDirection: "'clockwise' | 'counterclockwise'",
      rotationSpeedRpm: "número",
    }),
  },
  {
    id: "cartas-panales",
    moduleId: "tools",
    category: "tool",
    title: "Cartas de Panales",
    description: "Cuadricula hexagonal de estimulos para vision periferica/anti-supresion.",
    href: "/visual-lab/tools/cartas/panales",
    activityCatalogName: null,
    declaredState: "available",
    configParams: toDescriptors(PANALES_PARAM_KEYS, {
      rows: "número", columns: "número", cellSize: "'sm' | 'md' | 'lg'", redHex: "color", blueHex: "color",
    }),
  },
  {
    id: "oculomotricidad",
    moduleId: "tools",
    category: "tool",
    title: "Oculomotricidad",
    description: "Estimulo en movimiento configurable para entrenamiento de seguimiento/sacadicos.",
    href: "/visual-lab/tools/oculomotricidad",
    activityCatalogName: null,
    declaredState: "available",
    configParams: [
      ...toDescriptors(OCULOMOTOR_TIMING_PARAM_KEYS, {
        mode: "'adjustable' | 'preset' | 'random'", valueMs: "número", preset: "'slow' | 'medium' | 'fast'",
        minMs: "número", maxMs: "número",
      }),
      ...toDescriptors(OCULOMOTOR_WORKAREA_PARAM_KEYS, {
        mode: "'fullscreen' | 'reduced' | 'random'", amplitudePercent: "número (25-75)",
      }),
    ],
  },
  {
    id: "optotipos",
    moduleId: "tools",
    category: "tool",
    title: "Optotipos",
    description: "Cartilla digital de agudeza visual con distancia de exploracion configurable.",
    href: "/visual-lab/tools/optotipos",
    activityCatalogName: null,
    declaredState: "available",
    configParams: toDescriptors(OPTOTIPOS_AGUDEZA_PARAM_KEYS, {
      targetDecimal: "número", symbolType: "'letters' | 'numbers' | 'snellenE' | 'landoltC'",
      blockIndex: "número", viewingDistanceCm: "número", rojoVerdeEnabled: "booleano",
    }),
  },
  {
    id: "stimulus-generator",
    moduleId: "tools",
    category: "tool",
    title: "Generador de estímulos",
    description: "Estimulos visuales configurables (colores/numeros/letras/formas) para terapia y entrenamiento.",
    href: "/visual-lab/tools/stimulus-generator",
    activityCatalogName: null,
    declaredState: "available",
    configParams: toDescriptors(STIMULUS_GENERATOR_PARAM_KEYS, {
      categories: "objeto (colores/números/letras/formas)", size: "'sm' | 'md' | 'lg'",
      intervalMode: "'fixed' | 'random'", intervalMs: "número", intervalMinMs: "número",
      intervalMaxMs: "número", transitionMode: "'continuous' | 'blank'",
    }),
  },
];
