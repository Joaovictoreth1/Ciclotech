export const cycle = [
  {
    name: "Entrada",
    detail:
      "O manifesto de exemplo identifica a origem fictícia e as categorias selecionadas.",
    shape: "entry",
  },
  {
    name: "Triagem",
    detail:
      "Na consulta, a triagem representa a separação simulada do inventário antes da destinação.",
    shape: "sorting",
  },
  {
    name: "Destino",
    detail:
      "A última etapa encerra o percurso ilustrativo. Não comprova coleta ou reciclagem.",
    shape: "destination",
  },
];

/** @param {number} current @param {number} direction */
export function stepCycle(current, direction) {
  return (current + direction + cycle.length) % cycle.length;
}
