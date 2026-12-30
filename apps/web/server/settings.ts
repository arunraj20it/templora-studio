import { mkdir, readFile, rename, writeFile, unlink } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { Plugin, ViteDevServer, PreviewServer } from "vite";
import { z } from "zod";
import { localRequest } from "./mail.ts";

// Only allow local MongoDB or Atlas. Reject driver options that read files,
// delegate authentication or weaken certificate verification.
export function validMongo(value: string) {
  if (!/^mongodb(\+srv)?:\/\//.test(value) || /[\s\\#]/.test(value))
    return false;
  try {
    const u = new URL(value);
    const host = u.hostname.toLowerCase();
    if (u.protocol === "mongodb:") {
      if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) return false;
    } else if (u.port || !/^([a-z0-9-]+\.)+mongodb\.net$/.test(host))
      return false;
    if (!/^\/[\w-]{0,63}$/.test(u.pathname || "/")) return false;
    for (const [k, v] of u.searchParams) {
      if (
        ![
          "retryWrites",
          "w",
          "appName",
          "authSource",
          "directConnection",
          "replicaSet",
          "readPreference",
        ].includes(k) ||
        !/^[-\w. ]{1,128}$/.test(v)
      )
        return false;
    }
    return true;
  } catch {
    return false;
  }
}
const blob = z.strictObject({
  iv: z.string().regex(/^[A-Za-z0-9+/]{16}$/),
  data: z
    .string()
    .min(24)
    .max(190000)
    .regex(/^[A-Za-z0-9+/]+=*$/),
});
const payload = z.strictObject({
  id: z.string().regex(/^[0-9a-f]{64}$/),
  uri: z.string().max(3000).refine(validMongo).optional(),
  value: blob.optional(),
});
type BlobData = z.infer<typeof blob>;
export async function jsonStore(dir: string, id: string, value?: BlobData) {
  if (!/^[0-9a-f]{64}$/.test(id)) throw Error("Invalid profile");
  const path = join(dir, id + ".json");
  if (!value) {
    try {
      return blob.parse(JSON.parse(await readFile(path, "utf8")));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw e;
    }
  }
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const temp = path + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, JSON.stringify(blob.parse(value)), {
      mode: 0o600,
      flag: "wx",
    });
    await rename(temp, path);
  } finally {
    await unlink(temp).catch(() => {});
  }
  return value;
}
async function store({ id, uri, value }: z.infer<typeof payload>) {
  if (!uri)
    return jsonStore(join(homedir(), ".templora", "settings"), id, value);
  const { MongoClient } = await import("mongodb");
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 6000,
    connectTimeoutMS: 5000,
    socketTimeoutMS: 9000,
    maxPoolSize: 1,
    ...(uri.startsWith("mongodb+srv:") ? { tls: true } : {}),
  });
  try {
    const db = client.db(new URL(uri).pathname.slice(1) || "templora");
    const table = db.collection<{ _id: string; value: BlobData }>(
      "studio_settings",
    );
    if (value) {
      await table.replaceOne({ _id: id }, { value }, { upsert: true });
      return value;
    }
    const result = await table.findOne({ _id: id });
    return result ? blob.parse(result.value) : null;
  } finally {
    await client.close();
  }
}
export function settingsPlugin(): Plugin {
  function install(server: ViteDevServer | PreviewServer) {
    server.middlewares.use(async (req, res, next) => {
      if (req.url !== "/__templora/settings") return next();
      function reply(status: number, data: unknown) {
        res.writeHead(status, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        });
        res.end(JSON.stringify(data));
      }
      if (req.method !== "POST" || !localRequest(req, "x-templora-settings"))
        return reply(403, {});
      try {
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 205000) return reply(413, {});
          chunks.push(chunk);
        }
        const request = payload.safeParse(
          JSON.parse(Buffer.concat(chunks).toString("utf8")),
        );
        if (!request.success) return reply(400, {});
        try {
          return reply(200, { value: await store(request.data) });
        } catch {
          return reply(503, {});
        }
      } catch {
        return reply(400, {});
      }
    });
  }
  return {
    name: "templora-settings",
    configureServer: install,
    configurePreviewServer: install,
  };
}
