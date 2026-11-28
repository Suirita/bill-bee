import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const HTTP_METHOD_PATTERN = /export const (GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) =/g;

async function findRouteFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? findRouteFiles(path) : Promise.resolve(entry.name === "route.ts" ? [path] : []);
  }));

  return files.flat();
}

describe("API route conventions", () => {
  it("wraps every exported HTTP handler with the shared error middleware", async () => {
    const routeFiles = await findRouteFiles(join(process.cwd(), "src", "app", "api"));

    expect(routeFiles.length).toBeGreaterThan(0);

    for (const routeFile of routeFiles) {
      const source = await readFile(routeFile, "utf8");
      const methods = [...source.matchAll(HTTP_METHOD_PATTERN)].map((match) => match[1]);

      expect(methods.length, routeFile).toBeGreaterThan(0);
      for (const method of methods) {
        expect(source, `${routeFile}: ${method}`).toContain(`export const ${method} = withApiErrorHandling(`);
      }
    }
  });
});
