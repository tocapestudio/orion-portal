/**
 * Pruebas aisladas de la logica pura de physicalMaterial.ts - test
 * runner nativo de Node (node:test + node:assert/strict). Ejecutar con:
 *   node --test "src/lib/validation/physicalMaterial.test.ts"
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./physicalMaterial" + ".ts";
const mod = await import(modulePath);
const {
  MATERIAL_CATEGORY_VALUES,
  isValidMaterialCategory,
  validateMaterialForm,
  isMaterialAvailableForUse,
  sanitizeFileName,
  buildMaterialImagePath,
  MATERIAL_IMAGE_MAX_BYTES,
  validateMaterialImageBytes,
} = mod;

function validMaterialPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: "Brock Cord",
    description: "Cordón de convergencia con 3 cuentas",
    category: "vergencias",
    manufacturer: "Bernell",
    model: "BC-3",
    reference: "REF-001",
    location: "Armario A",
    observations: "",
    quantityAvailable: "3",
    quantityLoaned: "1",
    quantityInRepair: "0",
    quantityOutOfService: "0",
    ...overrides,
  };
}

describe("MATERIAL_CATEGORY_VALUES / isValidMaterialCategory", () => {
  test("contiene exactamente las 7 categorías pedidas", () => {
    assert.deepEqual(
      [...MATERIAL_CATEGORY_VALUES],
      ["vergencias", "oculomotricidad", "acomodacion", "motricidad_coordinacion", "estereopsis", "percepcion_visual", "otros"]
    );
  });

  test("acepta valores válidos y rechaza el resto", () => {
    for (const v of MATERIAL_CATEGORY_VALUES) assert.equal(isValidMaterialCategory(v), true);
    assert.equal(isValidMaterialCategory("inventada"), false);
    assert.equal(isValidMaterialCategory(""), false);
    assert.equal(isValidMaterialCategory(null), false);
  });
});

describe("validateMaterialForm - material válido", () => {
  test("acepta un material completo y recorta/convierte los valores", () => {
    const result = validateMaterialForm(validMaterialPayload({ name: "  Brock Cord  " }));
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.values.name, "Brock Cord");
      assert.equal(result.values.quantityAvailable, 3);
      assert.equal(result.values.quantityLoaned, 1);
      assert.equal(result.values.category, "vergencias");
    }
  });

  test("campos opcionales vacíos son válidos (description/manufacturer/model/reference/location/observations)", () => {
    const result = validateMaterialForm(
      validMaterialPayload({ description: "", manufacturer: "", model: "", reference: "", location: "", observations: "" })
    );
    assert.equal(result.valid, true);
  });

  test("cantidades vacías ('') se tratan como 0, no como error", () => {
    const result = validateMaterialForm(
      validMaterialPayload({ quantityAvailable: "", quantityLoaned: "", quantityInRepair: "", quantityOutOfService: "" })
    );
    assert.equal(result.valid, true);
    if (result.valid) {
      assert.equal(result.values.quantityAvailable, 0);
      assert.equal(result.values.quantityOutOfService, 0);
    }
  });
});

describe("validateMaterialForm - campos obligatorios", () => {
  test("nombre vacío es inválido", () => {
    const result = validateMaterialForm(validMaterialPayload({ name: "" }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.errors[0].message, /nombre/i);
  });

  test("nombre solo espacios es inválido", () => {
    assert.equal(validateMaterialForm(validMaterialPayload({ name: "   " })).valid, false);
  });

  test("categoría no válida es inválida", () => {
    const result = validateMaterialForm(validMaterialPayload({ category: "inventada" }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors[0].field, "category");
  });

  test("cantidad negativa es inválida", () => {
    const result = validateMaterialForm(validMaterialPayload({ quantityAvailable: "-1" }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors[0].field, "quantityAvailable");
  });

  test("cantidad no numérica es inválida", () => {
    assert.equal(validateMaterialForm(validMaterialPayload({ quantityLoaned: "tres" })).valid, false);
  });

  test("cantidad decimal es inválida (solo enteros)", () => {
    assert.equal(validateMaterialForm(validMaterialPayload({ quantityInRepair: "1.5" })).valid, false);
  });

  test("acumula varios errores a la vez (no se detiene en el primero)", () => {
    const result = validateMaterialForm(validMaterialPayload({ name: "", category: "x", quantityAvailable: "-1" }));
    assert.equal(result.valid, false);
    if (!result.valid) assert.equal(result.errors.length, 3);
  });
});

describe("isMaterialAvailableForUse", () => {
  test("true solo si quantityAvailable > 0", () => {
    assert.equal(isMaterialAvailableForUse(1), true);
    assert.equal(isMaterialAvailableForUse(0), false);
  });

  test("un material con unidades prestadas/en reparación/fuera de servicio pero 0 disponibles NO está disponible", () => {
    // La función solo recibe quantityAvailable a propósito - un total
    // alto en otros estados nunca debe hacer parecer "disponible" a
    // un material sin unidades libres.
    assert.equal(isMaterialAvailableForUse(0), false);
  });
});

describe("sanitizeFileName / buildMaterialImagePath", () => {
  test("sanitizeFileName conserva caracteres seguros y sustituye el resto por _", () => {
    assert.equal(sanitizeFileName("foto final (1).png"), "foto_final__1_.png");
    assert.equal(sanitizeFileName("brock-cord_2.jpg"), "brock-cord_2.jpg");
  });

  test("sanitizeFileName nunca devuelve vacío (solo el string vacío cae al valor de respaldo)", () => {
    assert.equal(sanitizeFileName(""), "imagen");
    // "???" no queda vacío tras sanear - cada carácter inseguro se
    // sustituye por "_", nunca se elimina.
    assert.equal(sanitizeFileName("???"), "___");
  });

  test("buildMaterialImagePath prefija siempre por ownerId (lo único que exige la policy de Storage)", () => {
    const path = buildMaterialImagePath("owner-123", "material-456", "foto.png", 1700000000000);
    assert.equal(path, "owner-123/material-456/1700000000000-foto.png");
    assert.equal(path.split("/")[0], "owner-123");
  });
});

describe("validateMaterialImageBytes", () => {
  const JPEG_HEADER = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  const PNG_HEADER = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const NOT_AN_IMAGE = Uint8Array.from(Buffer.from("esto no es una imagen"));

  test("MATERIAL_IMAGE_MAX_BYTES es exactamente 5 MB", () => {
    assert.equal(MATERIAL_IMAGE_MAX_BYTES, 5 * 1024 * 1024);
  });

  test("acepta una imagen JPEG real por debajo del límite de tamaño", () => {
    const result = validateMaterialImageBytes(1024, JPEG_HEADER);
    assert.equal(result.valid, true);
    if (result.valid) assert.equal(result.mimeType, "image/jpeg");
  });

  test("acepta una imagen PNG real por debajo del límite de tamaño", () => {
    const result = validateMaterialImageBytes(1024, PNG_HEADER);
    assert.equal(result.valid, true);
    if (result.valid) assert.equal(result.mimeType, "image/png");
  });

  test("rechaza un archivo que supera los 5 MB aunque la cabecera sea una imagen real", () => {
    const result = validateMaterialImageBytes(MATERIAL_IMAGE_MAX_BYTES + 1, JPEG_HEADER);
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.error, /5 MB/);
  });

  test("rechaza contenido que no es una imagen real aunque el tamaño sea válido (nunca confía en file.type)", () => {
    const result = validateMaterialImageBytes(1024, NOT_AN_IMAGE);
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.error, /[Ff]ormato/);
  });

  test("el límite de tamaño se comprueba antes que el formato (ambos fallan -> error de tamaño)", () => {
    const result = validateMaterialImageBytes(MATERIAL_IMAGE_MAX_BYTES + 1, NOT_AN_IMAGE);
    assert.equal(result.valid, false);
    if (!result.valid) assert.match(result.error, /5 MB/);
  });
});
