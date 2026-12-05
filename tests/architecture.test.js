import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { test } from "node:test";

const LOAD_TIME_MODULES = ["src/app/state.js", "src/app/persistence.js", "src/model/app-data.js"];

function sourceFiles(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith(".js") ? [path] : [];
  });
}

function importGraph() {
  const graph = new Map();
  for (const path of sourceFiles("src")) {
    const imports = [...readFileSync(path, "utf8").matchAll(/^import [^;]*? from "(\.[^"]+)";/gm)];
    graph.set(normalize(path), imports.map((match) => normalize(join(dirname(path), match[1]))));
  }
  return graph;
}

function findCycleThrough(graph, start) {
  const stack = [[start, [start]]];
  const visited = new Set();
  while (stack.length) {
    const [node, path] = stack.pop();
    for (const next of graph.get(node) ?? []) {
      if (next === start) return [...path, start];
      if (visited.has(next)) continue;
      visited.add(next);
      stack.push([next, [...path, next]]);
    }
  }
  return null;
}

test("modules that build the state at load time are not part of an import cycle", () => {
  const graph = importGraph();
  for (const module of LOAD_TIME_MODULES) assert.equal(findCycleThrough(graph, normalize(module)), null, module);
});
