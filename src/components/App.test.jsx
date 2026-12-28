import { act } from "react-dom/test-utils";
import { render, unmountComponentAtNode } from "react-dom";
import App from "./App";
import "./Result"; // deja listo el chunk que App carga con lazy

let container;

const RealDate = Date;

function setNow(instant) {
  global.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [instant]));
    }
  };
}

async function open(search) {
  window.history.replaceState(null, "", `/${search}`);
  await act(async () => {
    render(<App />, container);
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  return container.textContent;
}

beforeEach(() => {
  container = document.body.appendChild(document.createElement("div"));
  setNow("2027-01-01T03:00:00Z"); // medianoche del 1 de enero en Santiago
  // Dólar a $1.000, para que USD 1.400 sean $1.400.000
  global.fetch = async () => ({ json: async () => ({ serie: [{ valor: 1000 }] }) });
  AbortSignal.timeout = () => undefined;
});

afterEach(() => {
  unmountComponentAtNode(container);
  container.remove();
  global.Date = RealDate;
});

const link = () => container.querySelector('a[href^="https://impuestos.netlify.app"]').href;

test("sin año usa la operación renta 2027 y la pasa a Impuestos", async () => {
  const text = await open("?income=1400");
  expect(text).toContain("operación renta es el 2027 para rentas obtenidas el año 2026");
  expect(text).toContain("15.25%");
  expect(text).toContain("$2.562.000");
  expect(text).toContain("$1.186.500"); // (16.800.000 - 2.562.000) / 12
  expect(link()).toBe("https://impuestos.netlify.app/?income=1400000&year=2027");
});

test.each([
  ["2027", "15.25%"],
  ["2026", "14.5%"],
  ["2024", "13%"],
])("respeta year=%s y lo pasa a Impuestos", async (year, retencion) => {
  const text = await open(`?income=1400&year=${year}`);
  expect(text).toContain(`operación renta es el ${year}`);
  expect(text).toContain(retencion);
  expect(link()).toBe(`https://impuestos.netlify.app/?income=1400000&year=${year}`);
});

test.each(["2028", "2019", "abc", "2026abc"])("con year=%s usa 2027", async (year) => {
  const text = await open(`?income=1400&year=${year}`);
  expect(text).toContain("operación renta es el 2027");
  expect(link()).toContain("&year=2027");
});
