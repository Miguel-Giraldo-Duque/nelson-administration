import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { execFile } from "node:child_process";
import path from "node:path";
import { visualizer } from "rollup-plugin-visualizer";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import createHtmlPlugin from "vite-plugin-simple-html";
import { oficinaApiMiddleware } from "./scripts/oficina-api-middleware.ts";
import { runtimeConfig } from "./scripts/renderRuntimeConfig.ts";

// https://vitejs.dev/config/
export default defineConfig({
  server: {
    port: 5173,
    host: true,
    proxy: {
      "/auth/v1": {
        target: process.env.OFICINA_AUTH_URL || "http://127.0.0.1:9999",
        changeOrigin: true,
        rewrite: process.env.OFICINA_AUTH_URL
          ? undefined
          : (p) => p.replace(/^\/auth\/v1/, ""),
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    runtimeConfig(),
    {
      name: "oficina-excel",
      configureServer(server) {
        server.middlewares.use(oficinaApiMiddleware());
        server.middlewares.use("/oficina/excel.json", (req, res, next) => {
          if (req.method !== "GET") return next();
          execFile(
            "python3",
            [
              path.resolve(__dirname, "scripts/cargar-excel-oficina.py"),
              path.resolve(__dirname, "BASE DE DATOS 2026.xlsm"),
            ],
            { maxBuffer: 32 * 1024 * 1024 },
            (err, stdout) => {
              if (err) {
                res.statusCode = 500;
                res.end(String(err));
                return;
              }
              res.setHeader("content-type", "application/json");
              res.end(stdout);
            },
          );
        });
      },
    },
    visualizer({
      open: process.env.NODE_ENV !== "CI",
      filename: "./dist/stats.html",
    }),
    createHtmlPlugin({
      minify: true,
      inject: {
        data: {
          mainScript: `src/main.tsx`,
        },
      },
    }),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5 MiB
        // config.js is rewritten at deploy time: a precached copy would go stale.
        globIgnores: ["**/node_modules/**/*", "config.js"],
        // It blocks the app's startup: on a stalled network, fall back to the
        // cached copy instead of waiting for the request to fail.
        runtimeCaching: [
          {
            urlPattern: /\/config\.js$/,
            handler: "NetworkFirst",
            options: { networkTimeoutSeconds: 3 },
          },
        ],
      },
      manifest: false, // Use existing manifest.json from public/
    }),
  ],
  base: "./",
  build: {
    rolldownOptions: {
      output: {
        keepNames: true,
      },
    },
    sourcemap: true,
  },
  resolve: {
    preserveSymlinks: true,
    dedupe: ["react-router", "react-router-dom"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@/oficina/domain/excelImport": path.resolve(
        __dirname,
        "./src/oficina/domain/excelImport.browser.ts",
      ),
    },
  },
});
