import { byId } from "./dom.js";

const labels = {
  reference: "Código de referência",
  name: "Organização fictícia",
  cep: "CEP de exemplo",
  date: "Data do registro",
  items: "Categorias selecionadas",
};

/** @typedef {Omit<import("./ledger.js").Manifest, "items"> & {items: readonly string[]}} Receipt */

/** @param {Receipt} record */
export function receiptRows(record) {
  return [
    [labels.reference, record.reference],
    [labels.name, record.name],
    [labels.cep, record.cep],
    [labels.date, record.date],
    [
      labels.items,
      record.items
        .map((item) => (item === "Mobile" ? "Dispositivos móveis" : item))
        .join(", "),
    ],
  ];
}

export function initReceipt() {
  const receipt = byId("print-receipt", HTMLElement);
  const fields = byId("receipt-fields", HTMLDListElement);
  const print = byId("print-manifest", HTMLButtonElement);

  print.addEventListener("click", () => window.print());

  /** @param {Receipt | null} record */
  return (record) => {
    print.hidden = !record;
    receipt.classList.toggle("receipt-ready", Boolean(record));
    fields.replaceChildren();
    if (!record) return;
    for (const [label, value] of receiptRows(record)) {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const description = document.createElement("dd");
      term.textContent = label;
      description.textContent = value;
      row.append(term, description);
      fields.append(row);
    }
  };
}
