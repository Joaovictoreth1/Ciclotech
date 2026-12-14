import { describe, expect, it } from "vitest";
import { cycle, stepCycle } from "../../src/cycle-model.js";
import { receiptRows } from "../../src/receipt.js";
import { example } from "../../src/ledger.js";

describe("ciclo ilustrativo", () => {
  it("preserva a ordem do diagrama inicial", () => {
    expect(cycle.map(({ name }) => name)).toEqual([
      "Entrada",
      "Triagem",
      "Destino",
    ]);
    expect(new Set(cycle.map(({ shape }) => shape)).size).toBe(cycle.length);
  });

  it("permite avançar e voltar sem ultrapassar o diagrama", () => {
    for (let index = 0; index < cycle.length; index++) {
      expect(stepCycle(index, 0)).toBe(index);
      expect(stepCycle(stepCycle(index, 1), -1)).toBe(index);
    }
    expect(stepCycle(0, -1)).toBe(2);
    expect(stepCycle(2, 1)).toBe(0);
  });
});

describe("recibo fictício", () => {
  it("inclui apenas os campos do manifesto", () => {
    expect(receiptRows({ ...example, items: ["Computadores"] })).toEqual([
      ["Código de referência", example.reference],
      ["Organização fictícia", example.name],
      ["CEP de exemplo", example.cep],
      ["Data do registro", example.date],
      ["Categorias selecionadas", "Computadores"],
    ]);
  });

  it("usa o nome visível da categoria Mobile e mantém os dados literais", () => {
    const name = "Demonstração <b>local</b>";
    const rows = receiptRows({
      ...example,
      name,
      items: ["Mobile", "Infraestrutura"],
    });
    expect(rows[1][1]).toBe(name);
    expect(rows[4][1]).toBe("Dispositivos móveis, Infraestrutura");
  });
});
