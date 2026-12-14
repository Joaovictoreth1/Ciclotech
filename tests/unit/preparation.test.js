import { describe, expect, it } from "vitest";
import {
  normalizePreparation,
  preparation,
  preparationStatus,
  preparationText,
  readPreparation,
  savePreparation,
  storageKey,
} from "../../src/preparation-model.js";

describe("lista de preparação", () => {
  it("exporta passos marcados e pendentes em texto na ordem do guia", () => {
    const steps = [
      { id: "categoria", label: "Separei os equipamentos." },
      { id: "aceite", label: "Confirmei o aceite." },
    ];
    expect(preparationText(steps, ["aceite", "aceite", "desconhecido"])).toBe(
      "CicloTech OS — Lista de preparação\n1 de 5 passos marcados.\n\n[ ] Separei os equipamentos.\n[x] Confirmei o aceite.\n",
    );
  });

  it("ignora valores desconhecidos, duplicados e não textuais", () => {
    expect(
      normalizePreparation([
        "entrega",
        false,
        "categoria",
        "entrega",
        null,
        "inventado",
      ]),
    ).toEqual(["categoria", "entrega"]);
  });

  it.each([undefined, null, "categoria", {}, false])(
    "rejeita um valor que não é lista: %s",
    (input) => {
      expect(normalizePreparation(input)).toEqual([]);
    },
  );

  it.each([null, "{", "null", '{"categoria":true}'])(
    "reabre com segurança um registro inválido: %s",
    (raw) => {
      expect(readPreparation({ getItem: () => raw })).toEqual([]);
    },
  );

  it("usa uma chave própria e grava só as marcas na ordem do guia", () => {
    const records = new Map();
    const storage = {
      getItem: (key) => records.get(key) ?? null,
      setItem: (key, value) => records.set(key, value),
    };
    expect(savePreparation(storage, ["aceite", "categoria", "aceite"])).toBe(
      true,
    );
    expect([...records]).toEqual([[storageKey, '["categoria","aceite"]']]);
    expect(readPreparation(storage)).toEqual(["categoria", "aceite"]);
    expect(savePreparation(storage, [])).toBe(true);
    expect(readPreparation(storage)).toEqual([]);
  });

  it("trata falhas de leitura e gravação sem lançar exceção", () => {
    const blocked = () => {
      throw Error("blocked");
    };
    expect(readPreparation({ getItem: blocked })).toEqual([]);
    expect(savePreparation({ setItem: blocked }, ["arquivos"])).toBe(false);
  });

  it("o progresso só conta marcas válidas", () => {
    expect(preparationStatus(["aceite", "aceite", "desconhecido"])).toBe(
      "1 de 5 passos marcados.",
    );
    expect(preparationStatus([...preparation])).toBe("5 de 5 passos marcados.");
  });
});
