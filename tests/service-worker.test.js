import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";

const ROOT = new URL("..", import.meta.url).pathname;
const SHIPPED_FOLDERS = ["src", "styles", "assets"];
const SHIPPED_ROOT_FILES = ["index.html", "manifest.webmanifest"];

function filesBelow(folder) {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesBelow(path) : [path];
  });
}

function isShippedFile(path) {
  return !path.includes(".cleaned.") && !/\/(LICENSE|OFL)[^/]*$/.test(path);
}

function cachedFiles() {
  const source = readFileSync(join(ROOT, "sw.js"), "utf8");
  const list = source.match(/const APP_FILES = \[([\s\S]*?)\];/)[1];
  return [...list.matchAll(/"\.\/([^"]*)"/g)].map((match) => match[1]).filter(Boolean);
}

test("the service worker caches every shipped file, so the app works offline", () => {
  const shipped = SHIPPED_FOLDERS.flatMap((folder) => filesBelow(join(ROOT, folder)))
    .map((path) => relative(ROOT, path))
    .filter(isShippedFile);
  const expected = [...shipped, ...SHIPPED_ROOT_FILES].sort();
  assert.deepEqual([...cachedFiles()].sort(), expected);
});

test("the service worker cache name carries the app version", async () => {
  const { APP_VERSION } = await import("../src/config/version.js");
  const source = readFileSync(join(ROOT, "sw.js"), "utf8");
  assert.match(source, new RegExp(`const CACHE_NAME = "formline-${APP_VERSION.replaceAll(".", "\\.")}";`));
});

test("package.json and the app agree on the version", async () => {
  const { APP_VERSION } = await import("../src/config/version.js");
  const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.version, APP_VERSION);
});
