/**
 * Pruebas aisladas de la logica pura de professionalPhoto.ts - test
 * runner nativo de Node (node:test + node:assert/strict). Ejecutar con:
 *   node --test "src/lib/validation/professionalPhoto.test.ts"
 *
 * No repite las pruebas de athletePhoto.ts para la logica reutilizada
 * (isAllowedProfessionalPhotoMimeType/isStoredProfessionalPhotoPath/
 * sniffImageMimeType son exactamente las mismas funciones, ya probadas
 * ahi) - solo cubre lo que es propio de este archivo: el bucket y el
 * path builder.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";

const modulePath = "./professionalPhoto" + ".ts";
const mod = await import(modulePath);
const {
  PROFESSIONAL_PHOTO_BUCKET,
  PROFESSIONAL_PHOTO_MAX_BYTES,
  buildProfessionalPhotoPath,
  isAllowedProfessionalPhotoMimeType,
  isStoredProfessionalPhotoPath,
} = mod;

describe("PROFESSIONAL_PHOTO_BUCKET", () => {
  test("es un bucket distinto del de deportistas", () => {
    assert.equal(PROFESSIONAL_PHOTO_BUCKET, "professional-photos");
  });
});

describe("buildProfessionalPhotoPath", () => {
  test("prefija siempre por el id del profesional", () => {
    assert.equal(
      buildProfessionalPhotoPath("prof-123", "foto.jpg", 1700000000000),
      "prof-123/1700000000000-foto.jpg"
    );
  });

  test("sanea el nombre de archivo igual que buildAthletePhotoPath", () => {
    assert.equal(
      buildProfessionalPhotoPath("prof-123", "mi foto (1).png", 1),
      "prof-123/1-mi_foto__1_.png"
    );
  });

  test("dos profesionales distintos nunca comparten prefijo", () => {
    const a = buildProfessionalPhotoPath("prof-aaa", "foto.jpg", 1);
    const b = buildProfessionalPhotoPath("prof-bbb", "foto.jpg", 1);
    assert.notEqual(a.split("/")[0], b.split("/")[0]);
  });
});

describe("validacion reutilizada de athletePhoto.ts", () => {
  test("isAllowedProfessionalPhotoMimeType admite jpeg/png/webp", () => {
    assert.equal(isAllowedProfessionalPhotoMimeType("image/jpeg"), true);
    assert.equal(isAllowedProfessionalPhotoMimeType("image/gif"), false);
  });

  test("isStoredProfessionalPhotoPath distingue ruta de Storage de URL absoluta", () => {
    assert.equal(isStoredProfessionalPhotoPath("prof-123/169-foto.jpg"), true);
    assert.equal(isStoredProfessionalPhotoPath("https://old-cdn.example.com/foto.jpg"), false);
  });

  test("PROFESSIONAL_PHOTO_MAX_BYTES es el mismo limite que ATHLETE_PHOTO_MAX_BYTES (5 MB)", () => {
    assert.equal(PROFESSIONAL_PHOTO_MAX_BYTES, 5 * 1024 * 1024);
  });
});
