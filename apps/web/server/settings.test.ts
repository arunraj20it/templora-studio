import { it, expect } from "vitest";
import { jsonStore, validMongo } from "./settings";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
it("restricts MongoDB settings to local or Atlas without file or unsafe options", () => {
  for (const uri of [
    "mongodb://localhost:27017",
    "mongodb://127.0.0.1/app",
    "mongodb+srv://user:example@cluster.example.mongodb.net/templora?retryWrites=true&w=majority&appName=Studio",
  ])
    expect(validMongo(uri)).toBe(true);
  for (const uri of [
    "mongodb://example.com",
    "mongodb+srv://cluster.mongodb.net.evil.org",
    "mongodb://localhost/db?tlsCAFile=test",
    "mongodb+srv://cluster.mongodb.net/?tls=false",
    "mongodb://localhost/db?authMechanism=MONGODB-AWS",
    "mongodb://localhost/db?proxyHost=test",
  ])
    expect(validMongo(uri)).toBe(false);
});
it("stores separate encrypted JSON profiles and atomically replaces them", async () => {
  const dir = await mkdtemp(join(tmpdir(), "templora-"));
  try {
    const id = "a".repeat(64),
      value = { iv: "a".repeat(16), data: "b".repeat(32) };
    await jsonStore(dir, id, value);
    expect(await jsonStore(dir, id)).toEqual(value);
    expect(await jsonStore(dir, "b".repeat(64))).toBeNull();
    await expect(jsonStore(dir, "../invalid", value)).rejects.toThrow();
    const next = { ...value, data: "c".repeat(32) };
    await jsonStore(dir, id, next);
    expect(await jsonStore(dir, id)).toEqual(next);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
