import { afterEach, beforeEach, describe, expect, test } from "@jest/globals";
import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { loadEnvironment } from "./environment";

describe("loadEnvironment", () => {
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "scryvant-env-"));
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  test("prefers machine-local settings over shared development settings", () => {
    writeFileSync(
      join(directory, ".env"),
      "APP_ORIGIN=http://localhost:5173\n",
    );
    writeFileSync(
      join(directory, ".env.local"),
      "APP_ORIGIN=http://localhost:5174\n",
    );
    const target: NodeJS.ProcessEnv = {};

    loadEnvironment(target, directory);

    expect(target.APP_ORIGIN).toBe("http://localhost:5174");
  });

  test("does not replace variables supplied by the process", () => {
    writeFileSync(join(directory, ".env"), "PORT=5000\n");
    writeFileSync(join(directory, ".env.local"), "PORT=5001\n");
    const target: NodeJS.ProcessEnv = { PORT: "6000" };

    loadEnvironment(target, directory);

    expect(target.PORT).toBe("6000");
  });
});
