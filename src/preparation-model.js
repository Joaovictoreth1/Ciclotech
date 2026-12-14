export const storageKey = "ciclotech:preparation:v1";
export const preparation = Object.freeze([
  "categoria",
  "autorizacao",
  "arquivos",
  "aceite",
  "entrega",
]);

/** @param {unknown} value */
export function normalizePreparation(value) {
  if (!Array.isArray(value)) return [];
  return preparation.filter((id) => value.includes(id));
}

/** @param {Pick<Storage, "getItem">} storage */
export function readPreparation(storage) {
  try {
    const value = storage.getItem(storageKey);
    return normalizePreparation(value === null ? null : JSON.parse(value));
  } catch {
    return [];
  }
}

/** @param {Pick<Storage, "setItem">} storage @param {string[]} selected */
export function savePreparation(storage, selected) {
  try {
    storage.setItem(storageKey, JSON.stringify(normalizePreparation(selected)));
    return true;
  } catch {
    return false;
  }
}

/** @param {string[]} selected */
export function preparationStatus(selected) {
  const count = normalizePreparation(selected).length;
  return `${count} de ${preparation.length} passos marcados.`;
}

/** @param {{id: string, label: string}[]} steps @param {string[]} selected */
export function preparationText(steps, selected) {
  const marked = new Set(normalizePreparation(selected));
  return [
    "CicloTech OS — Lista de preparação",
    preparationStatus(selected),
    "",
    ...steps.map(({ id, label }) => `[${marked.has(id) ? "x" : " "}] ${label}`),
    "",
  ].join("\n");
}
