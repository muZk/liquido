import { calcular, configurarDeclaracion, obtenerConfiguracion } from "tax-cl";
import { MAX_YEAR, MIN_YEAR, getDefaultYear, getInitialYear } from "./years";

const at = (instant) => jest.useFakeTimers("modern").setSystemTime(new Date(instant));

afterEach(() => jest.useRealTimers());

describe("año por defecto", () => {
  test.each([
    ["2026-12-28T12:00:00Z"],
    ["2027-01-01T02:59:59Z"], // 31 de diciembre 23:59:59 en Santiago
    ["2027-01-01T03:00:00Z"], // 1 de enero 00:00 en Santiago
    ["2027-04-15T12:00:00Z"],
    ["2028-06-01T12:00:00Z"],
  ])("en %s es 2027", (instant) => {
    at(instant);
    expect(getDefaultYear()).toBe(2027);
    expect(getInitialYear("")).toBe(2027);
  });

  test("antes del último año soportado es el año siguiente", () => {
    at("2025-06-01T12:00:00Z");
    expect(getDefaultYear()).toBe(2026);
  });
});

describe("año de la URL", () => {
  beforeEach(() => at("2027-01-01T03:00:00Z"));

  test.each([2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027])("respeta %i", (year) => {
    expect(getInitialYear(`?income=1400000&year=${year}`)).toBe(year);
  });

  test.each(["", "abc", "2026abc", "2026.5", "-2026", "+2026", "02026", "2e3", "0", "2018", "2019", "2028", "9999"])(
    "usa el año por defecto con year=%s",
    (value) => {
      expect(getInitialYear(`?year=${encodeURIComponent(value)}`)).toBe(2027);
    }
  );
});

describe("tax-cl", () => {
  test("calcula completos todos los años soportados", () => {
    for (let year = MIN_YEAR; year <= MAX_YEAR; year++) {
      configurarDeclaracion(year);
      const { deuda, deudaModalidadParcial, retencion } = calcular(1400000);
      expect([deuda, deudaModalidadParcial, retencion].every(Number.isFinite)).toBe(true);
    }
  });

  // Si falla, tax-cl ya trae el año siguiente: sube MAX_YEAR
  test("no soporta un año después de MAX_YEAR", () => {
    expect(() => configurarDeclaracion(MAX_YEAR + 1)).toThrow();
  });

  test("operación renta 2027 con $1.400.000 mensuales (rentas de 2026)", () => {
    configurarDeclaracion(2027);
    const { UF, UTA, TOPE_IMPONIBLE_MENSUAL } = obtenerConfiguracion();
    const { sueldoAnual, retencion, cotizaciones, impuestos, deuda } = calcular(1400000);
    const [sis] = cotizaciones.total;

    expect(UF).toBe(41678.5);
    expect(UTA).toBe(873624);
    expect(UF * TOPE_IMPONIBLE_MENSUAL * 12).toBeCloseTo(45012780, 2);
    expect(0.8 * sueldoAnual).toBeCloseTo(13440000, 2);
    expect(sis.percent).toBe(1.79);
    expect(sis.value).toBeCloseTo(240576, 2);
    expect(retencion).toBeCloseTo(2562000, 2); // 15,25% de 2026, no el 16% de las boletas de 2027
    expect(impuestos).toBeCloseTo(0, 2);
    expect(deuda).toBeCloseTo(0, 2);
  });
});
