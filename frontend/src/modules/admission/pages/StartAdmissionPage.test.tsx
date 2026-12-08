import { renderWithQueryClient as render } from "@/test-utils/render-query";
import * as catalogs from "@/shared/api/catalogs-api";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import * as admission from "../api/admission-api";
import { StartAdmissionPage } from "./StartAdmissionPage";

afterEach(() => vi.useRealTimers());

it("crea el borrador sin datos de documento ni de acompañante que ya no aplican", async () => {
  vi.setSystemTime(new Date("2026-12-09T02:00:00Z"));
  vi.spyOn(catalogs, "getCountries").mockResolvedValue({
    data: [{ id: "1", nombre: "Guatemala" }],
  });
  vi.spyOn(catalogs, "getDepartments").mockResolvedValue({
    data: [{ id: "2", nombre: "Quetzaltenango", paisId: "1" }],
  });
  vi.spyOn(catalogs, "getMunicipalities").mockResolvedValue({
    data: [{ id: "3", nombre: "Quetzaltenango", departamentoId: "2" }],
  });
  vi.spyOn(catalogs, "getCatalog").mockResolvedValue({
    data: [{ id: "4", nombre: "Familiar" }],
  });
  const start = vi.spyOn(admission, "startAdmission").mockResolvedValue({
    data: { fichaInicial: { id: "10", version: 1, estado: "BORRADOR" } },
  });

  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<StartAdmissionPage />} />
        <Route path="/fichas/10" element={<h1>Borrador creado</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText(/^DPI\/CUI/), "0000000000001");
  const issuance = screen.getByLabelText("País de emisión del DPI/CUI");
  await screen.findAllByRole("option", { name: "Guatemala" });
  await user.selectOptions(issuance, "1");
  await user.selectOptions(
    screen.getByLabelText(/Tipo de documento/),
    "SIN_DOCUMENTO",
  );

  expect(screen.queryByLabelText("País de emisión del DPI/CUI")).toBeNull();
  expect(screen.queryByLabelText(/^DPI\/CUI/)).toBeNull();
  const companionAnswer = screen.getByLabelText("¿Viene acompañada?");
  expect(screen.queryByLabelText("Tipo de acompañante")).toBeNull();
  await user.selectOptions(companionAnswer, "SI");
  const companionType = screen.getByLabelText("Tipo de acompañante");
  await within(companionType).findByRole("option", { name: "Familiar" });
  await user.selectOptions(companionType, "4");
  await user.selectOptions(companionAnswer, "NO");
  expect(screen.queryByLabelText("Tipo de acompañante")).toBeNull();

  await user.type(
    screen.getByLabelText(/Nombre completo/),
    "Persona sintética",
  );
  fireEvent.change(screen.getByLabelText(/Fecha de nacimiento/), {
    target: { value: "1990-06-15" },
  });
  const attentionDate = screen.getByLabelText(/Fecha de atención/);
  expect(attentionDate).toHaveValue("2026-12-08");
  fireEvent.change(attentionDate, {
    target: { value: "2026-11-13" },
  });
  await user.selectOptions(screen.getByLabelText(/País de origen/), "1");
  await screen.findByRole("option", { name: "Quetzaltenango" });
  await user.selectOptions(
    screen.getByLabelText(/Departamento de origen/),
    "2",
  );
  const municipality = screen.getByLabelText(/Municipio de origen/);
  await within(municipality).findByRole("option", { name: "Quetzaltenango" });
  await user.selectOptions(municipality, "3");
  await user.click(
    screen.getByRole("button", { name: "Crear borrador y continuar" }),
  );

  expect(
    await screen.findByRole("heading", { name: "Borrador creado" }),
  ).toBeVisible();
  expect(start).toHaveBeenCalledExactlyOnceWith({
    nombre: "Persona sintética",
    tipoDocumento: "SIN_DOCUMENTO",
    fechaNacimiento: "1990-06-15",
    paisOrigenId: "1",
    departamentoOrigenId: "2",
    municipioOrigenId: "3",
    fechaEntrevista: "2026-11-13",
  });
});
