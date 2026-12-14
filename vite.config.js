import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { defineConfig } from "vite";

const pages = ["index", "guia", "acessibilidade", "404", "offline"];
const entry = Object.fromEntries(
  pages.map((page) => [
    page,
    new URL(`./${page}.html`, import.meta.url).pathname,
  ]),
);
const publicFiles = [
  "/diagram.svg",
  "/favicon.svg",
  "/favicon.ico",
  "/manifest.webmanifest",
];
const [globalRules] = readFileSync(
  new URL("./public/_headers", import.meta.url),
  "utf8",
).split("\n\n");
const headers = Object.fromEntries(
  globalRules
    .split("\n")
    .slice(1)
    .map((rule) => {
      const separator = rule.indexOf(":");
      return [
        rule.slice(0, separator).trim(),
        rule.slice(separator + 1).trim(),
      ];
    }),
);

export default defineConfig({
  appType: "mpa",
  build: { rollupOptions: { input: entry } },
  preview: { headers },
  plugins: [
    {
      name: "ciclotech-offline-shell",
      enforce: "post",
      generateBundle(_options, bundle) {
        void _options;
        const files = [...publicFiles];
        const optional = /\/assets\/(cycle-scene|charts)-/;
        const hash = createHash("sha256");
        const template = readFileSync(
          new URL("./sw-template.js", import.meta.url),
          "utf8",
        );
        hash.update(template);
        for (const path of publicFiles) {
          hash.update(
            readFileSync(new URL("./public" + path, import.meta.url)),
          );
        }
        for (const [file, item] of Object.entries(bundle).sort(([a], [b]) =>
          a.localeCompare(b),
        )) {
          const path = "/" + file;
          if (optional.test(path)) continue;
          files.push(path);
          hash
            .update(path)
            .update(item.type === "chunk" ? item.code : item.source);
        }
        const name = "ciclotech-shell:" + hash.digest("hex").slice(0, 16);
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: template.replace(
            "/* precache */ null",
            JSON.stringify({ name, files }),
          ),
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((request, response, next) => {
          const path = new URL(request.url, "http://localhost").pathname;
          if (
            request.method === "GET" &&
            request.headers.accept?.includes("text/html") &&
            path !== "/" &&
            !pages.some((page) => path === `/${page}.html`)
          ) {
            response.writeHead(404, {
              "Content-Type": "text/html; charset=utf-8",
              ...headers,
            });
            response.end(
              readFileSync(new URL("./dist/404.html", import.meta.url)),
            );
            return;
          }
          next();
        });
      },
    },
  ],
});
