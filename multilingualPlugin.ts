import { createServer, type Plugin, type ViteDevServer } from "vite";
import { resolve } from "node:path";
import { canonicalPaths } from "./canonicalPlugin";
import { basePath, languageFromPath, LEGACY_SLUGS, localizedPath } from "./src/lib/languagePaths";
import { LANGUAGES } from "./src/lib/languagePaths";
import { notFoundDocument } from "./src/lib/notFoundDocument";
export const MAX_PRERENDER_PAGES = 1000;
type Renderer = { renderPage(path: string): Promise<{ body: string; head: string }> };
function createRendererServer() {
  return createServer({
    server: { middlewareMode: true, watch: null, hmr: false },
    appType: "custom",
    plugins: [],
    configFile: false,
    resolve: { alias: { "@": resolve("src") } },
    esbuild: { jsx: "automatic", jsxDev: false },
    optimizeDeps: { noDiscovery: true, include: [], entries: [] },
    ssr: { optimizeDeps: { noDiscovery: true, include: [] } },
  });
}
export async function multilingualHtml(template: string, pathname: string, renderer: Renderer) {
  const language = languageFromPath(pathname);
  const { body, head } = await renderer.renderPage(pathname);
  // Article-owned social covers replace the homepage fallback, not accompany it.
  const pageTemplate = head.includes('property="og:image"')
    ? template.replace(/<meta\b(?=[^>]*(?:property=["']og:image(?::(?:width|height|alt))?["']|name=["']twitter:image["']))[^>]*>/gi, "")
    : template;
  const cleaned = pageTemplate
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta\b(?=[^>]*(?:name=["'](?:description|twitter:title|twitter:description)["']|property=["']og:(?:title|description|url|locale|type)["']))[^>]*>/gi, "")
    .replace(/<link\b(?=[^>]*rel=["'](?:canonical|alternate)["'])[^>]*>/gi, "")
    .replace(/<div id="first-screen">[\s\S]*?(?=<div id="root")/, "")
    .replace(/<script>if \(location.pathname[\s\S]*?<\/script>/, "")
    .replace(/<html\b[^>]*>/, `<html lang="${language}" dir="${language === "he" || language === "ar" ? "rtl" : "ltr"}">`);
  const staticHead = head.replace(/<(meta|link|title|script)\b/g, '<$1 data-static-head="true"');
  return cleaned.replace("</head>", `${staticHead}</head>`)
    .replace('<div id="root"></div>', `<div id="first-screen" data-page-snapshot>${body}</div><div id="root"></div>`)
    .replace('<body>', '<body class="first-paint">');
}
export function multilingualPlugin(): Plugin {
  let devRenderer: Promise<ViteDevServer> | undefined;
  return {
    name: "translated-static-pages", enforce: "post",
    configureServer(server) {
      server.httpServer?.once("close", () => { void devRenderer?.then((renderer) => renderer.close()); });
      server.watcher?.on("change", () => { void devRenderer?.then((renderer) => renderer.moduleGraph.invalidateAll()); });
      server.middlewares.use(async (req, res, next) => {
        const requestPath = req.url?.split("?")[0] ?? "/";
        const language = languageFromPath(requestPath);
        const base = basePath(requestPath.replace(/\/index\.html$/, "/"));
        const slug = base.startsWith("/blog/") ? base.slice(6) : "";
        if (LEGACY_SLUGS[slug]) { res.statusCode = 301; res.setHeader("Location", localizedPath(`/blog/${LEGACY_SLUGS[slug]}`, language)); res.end(); return; }
        if (!canonicalPaths().includes(localizedPath(base, language))) {
          // Public files and Vite's source/assets continue through their normal handlers.
          // Unknown browser page paths must not fall through to the homepage shell.
          const { existsSync } = await import("node:fs");
          const asset = /\.[a-z0-9]+$/i.test(requestPath) || /^\/(?:@|src\/|node_modules\/|assets\/|static-media\/)/.test(requestPath);
          const retired = base === "/family-transfers-athens-child-seats" || ["/transfers", "/tours", "/contact"].includes(base);
          if (asset || retired || existsSync(resolve("public", `.${requestPath}`))) return next();
          res.statusCode = 404;
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(notFoundDocument(requestPath));
          return;
        }
        try {
          const { readFile } = await import("node:fs/promises");
          const template = await server.transformIndexHtml(requestPath, await readFile("index.html", "utf8"));
          devRenderer ??= createRendererServer();
          const renderer = await (await devRenderer).ssrLoadModule("/src/static-entry.tsx") as Renderer;
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(await multilingualHtml(template, localizedPath(base, language), renderer));
        } catch (error) { next(error as Error); }
      });
    },
    async generateBundle(_options, bundle) {
      for (const language of LANGUAGES) {
        const fileName = language === "en" ? "404.html" : `${language}/404.html`;
        this.emitFile({ type: "asset", fileName, source: notFoundDocument(localizedPath("/404", language)) });
      }
      const paths = canonicalPaths();
      if (paths.length > MAX_PRERENDER_PAGES) throw new Error("Static language page limit exceeded");
      const index = bundle["index.html"];
      if (!index || index.type !== "asset") throw new Error("Missing HTML template");
      const template = typeof index.source === "string" ? index.source : new TextDecoder().decode(index.source);
      // Rendering only needs SSR transforms, not a second browser dependency scan.
      // The scan competes with the active build's esbuild service and can crash it.
      const server = await createRendererServer();
      try {
        const renderer = await server.ssrLoadModule("/src/static-entry.tsx") as Renderer;
        const emittedMedia = new Set<string>();
        for (const pathname of paths) {
          const fileName = pathname === "/" ? "index.html" : `${pathname.replace(/^\//, "").replace(/\/$/, "")}/index.html`;
          let html = await multilingualHtml(template, pathname, renderer);
          // ssrLoadModule returns source URLs for unoptimized small logos/maps.
          // Publish real files, never URLs that depend on the development server.
          const sourceAssets = [...new Set(html.match(/\/src\/assets\/[^"<>\s)]+/g) ?? [])];
          for (const sourceUrl of sourceAssets) {
            const cleanUrl = sourceUrl.split("?")[0];
            const filename = cleanUrl.split("/").pop();
            if (!filename) continue;
            const target = `static-media/${filename}`;
            if (!bundle[target] && !emittedMedia.has(target)) {
              const { readFile } = await import("node:fs/promises");
              this.emitFile({ type: "asset", fileName: target, source: await readFile(cleanUrl.slice(1)) });
              emittedMedia.add(target);
            }
            html = html.split(sourceUrl).join(`/${target}`);
          }
          const existing = bundle[fileName];
          if (existing?.type === "asset") existing.source = html;
          else this.emitFile({ type: "asset", fileName, source: html });
        }
      } finally { await server.close(); }
    },
  };
}