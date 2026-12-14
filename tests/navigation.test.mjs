import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = async (path) =>
  (await readFile(new URL(`../app/${path}`, import.meta.url), "utf8")).replace(/\r\n/g, "\n");

const shell = await read("components/site-shell.tsx");
const globals = await read("globals.css");
const components = await read("components.css");

function paths(name) {
  const list = new RegExp(`const ${name} = \\[([\\s\\S]*?)\\n\\]`).exec(shell)?.[1] ?? "";
  return [...list.matchAll(/href: "([^"]+)"/g)].map((match) => match[1]);
}

test("the main menu has the six approved pages and the footer keeps the rest", () => {
  assert.deepEqual(paths("navigation"), ["/", "/arbete", "/paket", "/process", "/om-mig", "/kontakt"]);
  assert.deepEqual(paths("footerNavigation"), ["/tjanster", "/insikter", "/verktyg"]);
});

test("the open mobile menu holds focus and gives it back", () => {
  assert.match(shell, /setAttribute\("inert", ""\)/);
  assert.match(shell, /removeAttribute\("inert"\)/);
  assert.match(shell, /event\.key === "Escape"[\s\S]{0,200}triggerRef\.current\?\.focus\(\)/);
  assert.match(shell, /getElementById\("main-content"\)\?\.focus/);
});

test("the menu becomes visible at once, so it can receive focus", () => {
  assert.match(globals, /\.main-nav\.is-open \{[^}]*visibility 0s;/);
});

test("the footer is painted above the fixed background", () => {
  assert.match(components, /\n\.site-footer \{\n {2}position: relative;\n {2}z-index: 1;/);
});

test("hover effects only apply to devices that can hover", () => {
  for (const [name, css] of [["globals.css", globals], ["components.css", components]]) {
    let depth = 0;
    const guards = [];
    for (const line of css.split("\n")) {
      if (/^\s*@media/.test(line)) guards.push({ depth, ok: /hover: hover|reduced-motion/.test(line) });
      if (line.includes(":hover") && !line.includes("scrollbar")) {
        assert.ok(guards.some((guard) => guard.ok), `${name}: unguarded ${line.trim()}`);
      }
      depth += (line.match(/\{/g) ?? []).length - (line.match(/\}/g) ?? []).length;
      while (guards.length && depth <= guards.at(-1).depth) guards.pop();
    }
  }
});
