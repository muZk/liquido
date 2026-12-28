import { configurarDeclaracion } from "tax-cl";

// Años de operación renta que tax-cl calcula completos. El 2019 está en la librería, pero sin
// tasa de retención (da NaN). Al subir tax-cl a una versión con un año nuevo, sube MAX_YEAR.
export const MIN_YEAR = 2020;
export const MAX_YEAR = 2027;

export function getDefaultYear() {
  // Nos importa la operación renta del próximo año, siempre que ya tenga valores
  return Math.min(new Date().getFullYear() + 1, MAX_YEAR);
}

// Año de ?year= en la URL. Si falta, está mal escrito o no está soportado, usa el año por defecto.
export function getInitialYear(search) {
  const param = new URLSearchParams(search).get("year") || "";
  const year = /^\d{4}$/.test(param) ? Number(param) : NaN;
  return year >= MIN_YEAR && year <= MAX_YEAR ? year : getDefaultYear();
}

// Deja tax-cl configurado antes del primer render, para que ningún cálculo use otro año.
export function configureInitialYear() {
  const year = getInitialYear(window.location.search);
  configurarDeclaracion(year);
  return year;
}
