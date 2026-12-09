import { describe, it, expect } from "vitest";
import { validarFormularioPet } from "@/lib/formulario-pet";

const base = { name: "Bidu", species: "dog", speciesOther: "", birthDate: "", adoptionDate: "" };
const TODAY = "2026-11-05";

describe("Data de adoção no cadastro do pet", () => {
  it("aceita a adoção sem informar a data", () => {
    expect(validarFormularioPet(base, TODAY)).toBeNull();
  });

  it("recusa nascimento do animal no futuro", () => {
    expect(validarFormularioPet({ ...base, birthDate:"2026-11-06" }, TODAY))
      .toBe("A data de nascimento do animal não pode ser no futuro");
  });

  it("aceita nascimento na data atual", () => {
    expect(validarFormularioPet({ ...base, birthDate:TODAY }, TODAY)).toBeNull();
  });

  it("recusa datas impossíveis, inclusive 29 de fevereiro fora de ano bissexto", () => {
    expect(validarFormularioPet({ ...base, birthDate:"2025-02-29" }, TODAY))
      .toBe("Data de nascimento do animal inválida");
    expect(validarFormularioPet({ ...base, adoptionDate:"2025-04-31" }, TODAY))
      .toBe("Data de adoção inválida");
  });

  it("recusa peso negativo ou zero", () => {
    expect(validarFormularioPet({ ...base, weight:"-2" }, TODAY))
      .toBe("O peso do animal deve ser maior que zero");
    expect(validarFormularioPet({ ...base, weight:0 }, TODAY))
      .toBe("O peso do animal deve ser maior que zero");
  });

  it("aceita uma data de adoção no passado", () => {
    expect(validarFormularioPet({ ...base, adoptionDate: "2025-03-10" }, TODAY)).toBeNull();
  });

  it("aceita a adoção no próprio dia", () => {
    expect(validarFormularioPet({ ...base, adoptionDate: TODAY }, TODAY)).toBeNull();
  });

  it("recusa a adoção com data no futuro", () => {
    expect(validarFormularioPet({ ...base, adoptionDate: "2026-11-06" }, TODAY)).toBe("A data de adoção não pode ser no futuro");
  });

  it("recusa a adoção antes do nascimento do pet", () => {
    expect(validarFormularioPet({ ...base, birthDate: "2025-06-01", adoptionDate: "2025-05-31" }, TODAY))
      .toBe("A adoção não pode ser antes do nascimento");
  });

  it("aceita a adoção no mesmo dia do nascimento", () => {
    expect(validarFormularioPet({ ...base, birthDate: "2025-06-01", adoptionDate: "2025-06-01" }, TODAY)).toBeNull();
  });

  it("mantém as regras já existentes de nome e espécie", () => {
    expect(validarFormularioPet({ ...base, name: "" }, TODAY)).toBe("Preencha nome e espécie");
    expect(validarFormularioPet({ ...base, species: "other" }, TODAY)).toBe("Informe qual é a espécie");
  });
});
