import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const path = "/guia.html#preparacao";

function checklist(page) {
  const form = page.getByRole("form", { name: "Lista de preparação" });
  return {
    form,
    status: form.getByRole("status"),
    checks: form.getByRole("checkbox"),
    reset: form.getByRole("button", { name: "Desmarcar todos" }),
  };
}

test("marca passos por teclado e mantém a lista ao reabrir o guia", async ({
  page,
}) => {
  await page.goto(path);
  const { form, status, checks, reset } = checklist(page);
  await expect(form).toBeVisible();
  await expect(checks).toHaveCount(5);
  await expect(reset).toBeDisabled();
  await checks.first().focus();
  await page.keyboard.press("Space");
  await expect(checks.first()).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(checks.nth(1)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(status).toContainText("2 de 5");
  await page.reload();
  await expect(checks.first()).toBeChecked();
  await expect(checks.nth(1)).toBeChecked();
  await expect(checks.nth(2)).not.toBeChecked();
  await reset.click();
  await expect(status).toContainText("0 de 5");
  await expect(reset).toBeFocused();
  await page.reload();
  await expect(status).toContainText("0 de 5");
});

test("sincroniza marcações e limpeza entre abas sem mudar o foco", async ({
  page,
  context,
}) => {
  await page.goto(path);
  const second = await context.newPage();
  await second.goto(path);
  const firstList = checklist(page);
  const secondList = checklist(second);
  await secondList.checks.nth(2).focus();
  await firstList.checks.last().check();
  await expect(secondList.checks.last()).toBeChecked();
  await expect(secondList.checks.nth(2)).toBeFocused();
  await secondList.checks.nth(2).check();
  await expect(firstList.status).toContainText("2 de 5");
  await second.evaluate(() => localStorage.clear());
  await expect(firstList.status).toContainText("0 de 5");
  await expect(secondList.checks.nth(2)).toBeChecked();
  await second.reload();
  await expect(secondList.checks.nth(2)).not.toBeChecked();
});

test("continua marcando passos na sessão com armazenamento bloqueado", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await page.goto(path);
  const { status, checks } = checklist(page);
  await checks.nth(3).check();
  await expect(status).toContainText("1 de 5");
  await expect(status).toContainText("só nesta página");
  await page.reload();
  await expect(status).toContainText("0 de 5");
});

test("permite completar a preparação sem conexão", async ({
  page,
  context,
}) => {
  await page.goto(path);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() =>
      page.evaluate(() => navigator.serviceWorker.controller !== null),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  const { status, checks } = checklist(page);
  for (const check of await checks.all()) await check.check();
  await expect(status).toContainText("5 de 5");
  await page.reload();
  await expect(status).toContainText("5 de 5");
  await expect(
    page.getByText("O mapa da demonstração", { exact: false }),
  ).toBeVisible();
});

test("baixa a lista em texto com as marcas atuais por teclado", async ({
  page,
}) => {
  await page.goto(path);
  const { checks, form } = checklist(page);
  await checks.first().check();
  const download = page.waitForEvent("download");
  await form
    .getByRole("button", { name: "Baixar lista (.txt)" })
    .press("Enter");
  const file = await download;
  expect(file.suggestedFilename()).toBe("ciclotech-lista-de-preparacao.txt");
  const contents = await readFile(await file.path(), "utf8");
  expect(contents).toContain("1 de 5 passos marcados.");
  expect(contents).toContain("[x] Separei os equipamentos por categoria.");
  expect(contents).toContain("[ ] Confirmei autorização");
});
