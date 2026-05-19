import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";

const isProd = process.argv.includes("--mode=production");
const root = resolve(".");
const distDir = resolve(root, "dist");
const webDistDir = resolve(root, "web", "dist");

rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });
mkdirSync(webDistDir, { recursive: true });

await Promise.all([
  build({
    entryPoints: [resolve(root, "src", "client", "main.ts")],
    bundle: true,
    platform: "browser",
    format: "iife",
    target: "es2020",
    outfile: resolve(distDir, "client.js"),
    sourcemap: !isProd,
    minify: isProd,
    logLevel: "info",
  }),
  build({
    entryPoints: [resolve(root, "src", "server", "main.ts")],
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node22",
    outfile: resolve(distDir, "server.js"),
    sourcemap: !isProd,
    minify: isProd,
    logLevel: "info",
  }),
  build({
    entryPoints: [resolve(root, "web", "src", "app.ts")],
    bundle: true,
    platform: "browser",
    format: "iife",
    target: "es2020",
    outfile: resolve(webDistDir, "ui.js"),
    sourcemap: !isProd,
    minify: isProd,
    logLevel: "info",
  }),
]);

copyFileSync(resolve(root, "web", "src", "ui.html"), resolve(webDistDir, "ui.html"));
