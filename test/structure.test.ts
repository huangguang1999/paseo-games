import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/** Rules a contributor cannot see from the types. */

const root = join(import.meta.dirname, "..");
const files = (folder: string) => readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
  .map((entry) => { const path = join(entry.parentPath, entry.name); return { path: relative(root, path), text: readFileSync(path, "utf8") }; });
const client = files("client");

describe("the plugin's structure", () => {
  it("keeps the browser's own objects in client/core/web, for phones have none", () => {
    const used = client.filter(({ path, text }) => !path.startsWith("client/core/web/") && /\b(document|window|navigator|localStorage|location)\.|\bnew (MutationObserver|ResizeObserver|FontFace|Blob)\b/.test(text));
    expect(used.map(({ path }) => path)).toEqual([]);
  });

  it("lets games know the core, and never the core a game", () => {
    const knowing = client.filter(({ path, text }) => path.startsWith("client/core/") && /from "(\.\.\/)+games/.test(text));
    expect(knowing.map(({ path }) => path)).toEqual([]);
  });

  it("writes no classes, which the older phone engine cannot run", () => {
    expect(client.filter(({ text }) => /^\s*(export )?(default )?(abstract )?class \w/m.test(text)).map(({ path }) => path)).toEqual([]);
  });

  it("imports only what Paseo gives a client bundle", () => {
    const allowed = /^(\.|react$|react-native$|zod$|@tanstack\/react-query$|@getpaseo\/plugin($|\/client($|\/ui$)))/;
    for (const { path, text } of client) {
      const foreign = [...text.matchAll(/^import (?!type\b)[^;]*? from "([^"]+)"/gm)].map((match) => match[1]!).filter((name) => !allowed.test(name));
      expect(foreign, path).toEqual([]);
    }
  });

  it("asks for no type that an installed plugin cannot find", () => {
    // Without `node_modules`, Paseo knows its SDK, its protocol and the libraries it supplies. Anything else fails the load.
    const known = /^(\.|node:|(react|react-native|zod|@tanstack\/react-query)$|@getpaseo\/(plugin($|\/(client|client\/ui|server)$)|protocol\/))/;
    for (const { path, text } of [...client, ...files("server"), ...files("shared")]) {
      const foreign = [...text.matchAll(/^(?:import|export)\b[^;]*? from "([^"]+)"/gm)].map((match) => match[1]!).filter((name) => !known.test(name));
      expect(foreign, path).toEqual([]);
    }
  });
});
