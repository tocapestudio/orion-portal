/**
 * Pruebas aisladas de la logica pura de athletePhoto.ts - test runner
 * nativo de Node (node:test + node:assert/strict). Ejecutar con:
 *   node --test "src/lib/validation/athletePhoto.test.ts"
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./athletePhoto" + ".ts";
const mod = await import(modulePath);
const {
  ATHLETE_PHOTO_MAX_BYTES,
  isAllowedAthletePhotoMimeType,
  sanitizeAthletePhotoFileName,
  buildAthletePhotoPath,
  isStoredAthletePhotoPath,
  sniffImageMimeType,
} = mod;

describe("isAllowedAthletePhotoMimeType", () => {
  test("admite exactamente jpeg/png/webp", () => {
    assert.equal(isAllowedAthletePhotoMimeType("image/jpeg"), true);
    assert.equal(isAllowedAthletePhotoMimeType("image/png"), true);
    assert.equal(isAllowedAthletePhotoMimeType("image/webp"), true);
  });

  test("rechaza otros tipos, incluidos otros formatos de imagen", () => {
    assert.equal(isAllowedAthletePhotoMimeType("image/gif"), false);
    assert.equal(isAllowedAthletePhotoMimeType("image/svg+xml"), false);
    assert.equal(isAllowedAthletePhotoMimeType("application/pdf"), false);
    assert.equal(isAllowedAthletePhotoMimeType(""), false);
  });
});

describe("sanitizeAthletePhotoFileName", () => {
  test("conserva letras, numeros, punto, guion y guion bajo", () => {
    assert.equal(sanitizeAthletePhotoFileName("foto-2024_v2.jpg"), "foto-2024_v2.jpg");
  });

  test("sustituye cualquier otro caracter por guion bajo", () => {
    assert.equal(sanitizeAthletePhotoFileName("foto perfil (1).jpg"), "foto_perfil__1_.jpg");
  });

  test("usa un valor de respaldo solo si el nombre original ya estaba vacio", () => {
    // El regex SUSTITUYE cada caracter invalido por "_", nunca lo
    // elimina - por eso un nombre de puros caracteres invalidos (p.ej.
    // "???") se sanea a "___", no al valor de respaldo (mismo
    // comportamiento que sanitizeFileName en physicalMaterial.ts).
    assert.equal(sanitizeAthletePhotoFileName("???"), "___");
    assert.equal(sanitizeAthletePhotoFileName(""), "foto");
  });
});

describe("buildAthletePhotoPath", () => {
  test("siempre prefijado por athleteId, timestamp y nombre saneado", () => {
    assert.equal(
      buildAthletePhotoPath("athlete-123", "Mi Foto.PNG", 1700000000000),
      "athlete-123/1700000000000-Mi_Foto.PNG"
    );
  });
});

describe("isStoredAthletePhotoPath", () => {
  test("una URL absoluta antigua NO es una ruta de Storage", () => {
    assert.equal(isStoredAthletePhotoPath("https://cdn.example.com/foto.jpg"), false);
    assert.equal(isStoredAthletePhotoPath("http://legacy.example.com/x.png"), false);
  });

  test("una ruta de Storage real si lo es", () => {
    assert.equal(isStoredAthletePhotoPath("athlete-123/1700000000000-foto.jpg"), true);
  });
});

describe("sniffImageMimeType", () => {
  test("reconoce la cabecera real de JPEG", () => {
    const bytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    assert.equal(sniffImageMimeType(bytes), "image/jpeg");
  });

  test("reconoce la cabecera real de PNG", () => {
    const bytes = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.equal(sniffImageMimeType(bytes), "image/png");
  });

  test("reconoce la cabecera real de WebP (RIFF....WEBP)", () => {
    const bytes = Uint8Array.from([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    assert.equal(sniffImageMimeType(bytes), "image/webp");
  });

  test("un archivo que no empieza por ninguna cabecera real no cuela aunque declare un content-type valido", () => {
    // Mismos bytes que un .txt cualquiera - el llamador nunca debe
    // confiar en file.type del navegador, solo en esta cabecera real.
    const bytes = Uint8Array.from(Buffer.from("esto no es una imagen"));
    assert.equal(sniffImageMimeType(bytes), null);
  });

  test("un buffer demasiado corto no coincide con ninguna cabecera", () => {
    assert.equal(sniffImageMimeType(Uint8Array.from([0xff, 0xd8])), null);
  });
});

describe("ATHLETE_PHOTO_MAX_BYTES", () => {
  test("es exactamente 5 MB", () => {
    assert.equal(ATHLETE_PHOTO_MAX_BYTES, 5 * 1024 * 1024);
  });
});
