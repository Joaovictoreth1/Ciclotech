import { expect, test } from "@playwright/test";
import axe from "axe-core";

const diagram = /Diagrama do ciclo dos eletrônicos/;

async function scan(page) {
  await page.evaluate(axe.source);
  const failures = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
    });
    return violations.map(({ id, nodes }) => [
      id,
      nodes.map(({ target }) => target),
    ]);
  });
  expect(failures).toEqual([]);
}

async function largeText(page) {
  await page.evaluate(() => {
    const elements = Array.from(document.querySelectorAll("*")).filter(
      (element) => element instanceof HTMLElement,
    );
    const sizes = elements.map((element) =>
      parseFloat(getComputedStyle(element).fontSize),
    );
    elements.forEach((element, index) => {
      if (Number.isFinite(sizes[index])) {
        element.style.fontSize = sizes[index] * 2 + "px";
      }
    });
  });
}

async function noOverflow(page) {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1);
}

test("mantém palavras e controles do cabeçalho separados a 200%", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 850 });
  await page.goto("/");
  await largeText(page);
  const violations = await page.locator("#nav-header").evaluate((header) => {
    const controls = [...header.querySelectorAll("a, button")];
    const problems = [];
    for (const [index, control] of controls.entries()) {
      const box = control.getBoundingClientRect();
      const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        for (const word of node.textContent.matchAll(/[\p{L}\p{N}]+/gu)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          const fragments = [...range.getClientRects()];
          if (
            fragments.length !== 1 ||
            fragments.some(
              (part) => part.left < box.left - 1 || part.right > box.right + 1,
            )
          ) {
            problems.push(word[0]);
          }
        }
      }
      for (const other of controls.slice(index + 1)) {
        const next = other.getBoundingClientRect();
        if (
          Math.min(box.right, next.right) - Math.max(box.left, next.left) > 1 &&
          Math.min(box.bottom, next.bottom) - Math.max(box.top, next.top) > 1
        ) {
          problems.push([control.textContent.trim(), other.textContent.trim()]);
        }
      }
    }
    return problems;
  });
  expect(violations).toEqual([]);
  await noOverflow(page);
});

async function lookup(page, reference) {
  const form = page.locator("#tracker-form");
  await form.locator("input").fill(reference);
  await form.locator("button[type=submit]").click();
}

test("carrega o modelo local somente sob demanda e percorre o ciclo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const requests = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("/");
  expect(requests.filter((url) => /assets\/cycle-scene-/.test(url))).toEqual(
    [],
  );
  const image = page.getByRole("img", { name: diagram });
  await expect(image).toBeVisible();
  const toggle = page.getByRole("button", { name: "Modelo 3D" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(image).toBeHidden();
  await expect(page.locator(".cycle-face")).toHaveCount(15);
  await expect(page.locator("#cycle-status")).toContainText("Entrada");
  expect(requests.some((url) => /cycle-scene-.*\.js$/.test(url))).toBe(true);
  expect(requests.some((url) => /cycle-scene-.*\.css$/.test(url))).toBe(true);
  const next = page.getByRole("button", { name: "Próxima etapa" });
  for (const phase of ["Triagem", "Destino", "Entrada"]) {
    await next.click();
    await expect(page.locator("#cycle-status")).toContainText(phase);
  }
  await toggle.click();
  await expect(image).toBeVisible();
  await expect(next).toBeHidden();
});

for (const extension of ["js", "css"]) {
  test(
    "mantém o diagrama quando o recurso 3D falha: " + extension,
    async ({ page }) => {
      await page.route(
        new RegExp("cycle-scene-.*\\." + extension + "$"),
        (route) => route.abort(),
      );
      await page.goto("/");
      await page.getByRole("button", { name: "Modelo 3D" }).click();
      await expect(page.locator("#cycle-status")).toContainText(
        "Modelo indisponível",
      );
      await expect(page.getByRole("img", { name: diagram })).toBeVisible();
    },
  );
}

test("a preferência de movimento mantém ou restaura a ilustração", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Modelo 3D" });
  const image = page.getByRole("img", { name: diagram });
  await expect(toggle).toBeHidden();
  await expect(image).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await toggle.click();
  const next = page.getByRole("button", { name: "Próxima etapa" });
  await next.focus();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(toggle).toBeHidden();
  await expect(image).toBeVisible();
  await expect(page.locator("#cycle-preview")).toBeFocused();
});

test("sem JavaScript, a introdução e o guia continuam navegáveis", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  try {
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("img", { name: diagram })).toBeVisible();
    await expect(page.getByRole("button", { name: "Modelo 3D" })).toBeHidden();
    await page.getByRole("link", { name: "Guia de descarte" }).first().click();
    await expect(
      page.getByRole("heading", { name: "Guia de descarte" }),
    ).toBeVisible();
    await page
      .getByText("Antes de simular", { exact: true })
      .first()
      .press("Enter");
    await expect(page.getByText(/verifique se há arquivos/)).toBeVisible();
  } finally {
    await context.close();
  }
});

test("imprime só o manifesto consultado e limpa o recibo em nova pesquisa inválida", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.print = () => {
      document.body.dataset.printCalled = "true";
    };
  });
  await page.goto("/");
  const print = page.getByRole("button", { name: "Imprimir recibo" });
  await expect(print).toBeHidden();
  await lookup(page, "CT-A1B2-C3D4");
  await expect(print).toBeVisible();
  await print.click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-print-called",
    "true",
  );
  const receipt = page.locator("#print-receipt");
  await expect(receipt).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(receipt).toBeVisible();
  await expect(receipt.locator("dd")).toHaveText([
    "CT-A1B2-C3D4",
    "Empresa Exemplo",
    "01310-100",
    "01/01/2025",
    "Computadores",
  ]);
  await expect(page.locator("main")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await lookup(page, "CT-FFFF-FFFF");
  await expect(print).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(receipt).toBeHidden();
  await expect(page.locator("main")).toBeVisible();
});

for (const path of [
  "/",
  "/guia.html",
  "/acessibilidade.html",
  "/offline.html",
  "/404.html",
]) {
  test(
    "mantém navegação, contraste e largura a 200% em " + path,
    async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 850 });
      await page.goto(path);
      await scan(page);
      await largeText(page);
      await noOverflow(page);
      await page.keyboard.press("Tab");
      const skip = page.getByRole("link", { name: "Ir para o conteúdo" });
      await expect(skip).toBeFocused();
      await skip.press("Enter");
      await expect(page.getByRole("main")).toBeFocused();
    },
  );
}

test("serve 404 real para URLs desconhecidas sem transformar arquivos em páginas", async ({
  page,
  request,
}) => {
  const response = await page.goto("/nao/existe");
  expect(response.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Página não encontrada" }),
  ).toBeVisible();
  const missing = await request.get("/assets/missing.js");
  expect(missing.status()).toBe(404);
  await page.getByRole("link", { name: "Abrir CicloTech" }).click();
  await expect(page.getByRole("heading", { level: 1 }).first()).toContainText(
    "Logística",
  );
});

test("reabre a demonstração e o guia offline sem pré-carregar o modelo ou gráficos", async ({
  page,
  context,
}) => {
  const devtools = await context.newCDPSession(page);
  await page.goto("/");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "/manifest.webmanifest",
  );
  const manifest = await devtools.send("Page.getAppManifest");
  expect(new URL(manifest.url).pathname).toBe("/manifest.webmanifest");
  expect(manifest.errors).toEqual([]);
  expect(JSON.parse(manifest.data)).toMatchObject({
    start_url: "/",
    display: "standalone",
  });
  await devtools.detach();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() =>
      page.evaluate(() => Boolean(navigator.serviceWorker.controller)),
    )
    .toBe(true);
  const urls = await page.evaluate(async () => {
    const names = await caches.keys();
    const storage = await caches.open(
      names.find((key) => key.startsWith("ciclotech-shell:")),
    );
    return (await storage.keys()).map((request) => request.url);
  });
  expect(urls.some((url) => /cycle-scene-|\/charts-/.test(url))).toBe(false);
  await context.setOffline(true);
  await page.goto("/guia.html");
  await expect(
    page.getByRole("heading", { name: "Guia de descarte" }),
  ).toBeVisible();
  await page.goto("/");
  await lookup(page, "CT-A1B2-C3D4");
  await expect(
    page.getByRole("button", { name: "Imprimir recibo" }),
  ).toBeVisible();
  await page.goto("/rota/sem/cache");
  await expect(
    page.getByRole("heading", { name: "Você está offline" }),
  ).toBeVisible();
});
