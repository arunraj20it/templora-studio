import { saveSettings, storageMode } from "../../services/settings";
import { useState, useRef, useEffect } from "react";
import { Waiting } from "./Waiting";
import { decode } from "./generation";
import { useLiveQuery } from "dexie-react-hooks";
import { Link } from "react-router-dom";
import { B } from "../../components/ui";
import { db } from "../../services/db";
import {
  names,
  initial,
  endpoint,
  connect,
  identity,
  keys,
  configSchema,
  ollamaMinutes,
  type Config,
  type Kind,
} from "./providers";
import { Cable, Check, Trash2 } from "lucide-react";
export function useConfigs() {
  return useLiveQuery(async () => {
    const saved = await db.prefs.toArray();
    return {
      list: saved
        .filter((v) => v.key.startsWith("provider/"))
        .map((v) => configSchema.parse(JSON.parse(v.value))),
      preferred: saved.find((v) => v.key === "defaultProvider")?.value,
    };
  });
}
export function AISettings() {
  const data = useConfigs();
  const [chosen, pick] = useState<Kind>();
  if (!data) return <p>Reading settings…</p>;
  const kind =
    chosen ??
    data.list.find((c) => c.kind === data.preferred)?.kind ??
    "ollama";
  const current = data.list.find((v) => v.kind === kind);
  return (
    <div className="stack">
      <div className="row spread wrap">
        <div>
          <h1>AI providers</h1>
          <p>Optional connections for generating and refining emails.</p>
        </div>
        <Link className="accent" to="/generate">
          Open generator →
        </Link>
      </div>
      <div className="aiGrid">
        <section className="box stack">
          <h2>Connections</h2>
          {(Object.keys(names) as Kind[]).map((k) => (
            <B
              key={k}
              className="w-full"
              variant={kind === k ? "default" : "outline"}
              onClick={() => pick(k)}
            >
              {names[k]}
              {data.list.some((v) => v.kind === k) && <Check />}
              {data.preferred === k ? " · Default" : ""}
            </B>
          ))}
          <small>
            Saved keys are encrypted in {storageMode}. Use a trusted device.
            Remove the connection to forget its saved key.
          </small>
        </section>
        <Connection
          key={kind + (current?.base ?? "")}
          current={current}
          kind={kind}
          preferred={data.preferred === kind || !data.list.length}
        />
      </div>
    </div>
  );
}
function Connection({
  current,
  kind,
  preferred,
}: {
  current?: Config;
  kind: Kind;
  preferred: boolean;
}) {
  const [c, update] = useState(current ?? initial(kind)),
    [key, secret] = useState(
      current ? (keys.get(identity(current)) ?? "") : "",
    ),
    [models, list] = useState<string[]>([]),
    [busy, wait] = useState(false),
    [status, say] = useState(""),
    [primary, mark] = useState(preferred);
  const testing = useRef<AbortController | null>(null);
  useEffect(() => () => testing.current?.abort(), []);
  async function run(op: string) {
    say("");
    wait(true);
    try {
      if (
        kind === "ollama" &&
        !configSchema.shape.timeoutMinutes.safeParse(c.timeoutMinutes).success
      )
        throw Error("Choose a whole number from 1 to 120 minutes.");
      const id = identity(c);
      if (op === "sample") {
        testing.current = new AbortController();
        const start = Date.now();
        const reply = await connect(
          c,
          key,
          testing.current.signal,
          undefined,
          say,
        ).generate(
          'Return exactly this JSON object and nothing else: {"ready":true}',
        );
        const value = decode(reply) as { ready?: unknown } | null;
        if (value?.ready !== true)
          throw Error(
            "Model responded, but did not follow the JSON test. Enable JSON mode or choose another model.",
          );
        say(
          "Model returned valid JSON in " +
            ((Date.now() - start) / 1000).toFixed(1) +
            " seconds.",
        );
      } else if (op === "test") {
        testing.current = new AbortController();
        const items = await connect(
          c,
          key,
          testing.current.signal,
          undefined,
          say,
        ).models();
        list(items);
        if (!items.length)
          throw Error("Connected, but no models are available.");
        if (!c.model) update({ ...c, model: items[0]! });
        say(
          c.model && !items.includes(c.model)
            ? "Connected. Selected model was not in the returned list. Check availability."
            : "Connected · " +
                items.length +
                " models listed. Generation support depends on the model.",
        );
      } else if (op === "save") {
        const value = configSchema.parse({
          ...c,
          base: endpoint(c),
          model: c.model.trim(),
        });
        if (!value.model) throw Error("Enter or select a model.");
        if (key && JSON.stringify(value).includes(key))
          throw Error("Remove API credentials from the endpoint and model.");
        connect(value, key);
        await saveSettings((data) => {
          data.prefs["provider/" + kind] = JSON.stringify(value);
          if (primary) data.prefs.defaultProvider = kind;
          else if (preferred) delete data.prefs.defaultProvider;
          if (current) delete data.tokens[identity(current)];
          if (key) data.tokens[id] = key;
        });
        say("Connection settings saved.");
      } else if (
        current &&
        confirm("Remove this provider and its saved key?")
      ) {
        await saveSettings((data) => {
          delete data.tokens[identity(current)];
          delete data.prefs["provider/" + kind];
          if (preferred) delete data.prefs.defaultProvider;
        });
        secret("");
        update(initial(kind));
      }
    } catch (e) {
      say(e instanceof Error ? e.message : "Connection failed");
    } finally {
      testing.current = null;
      wait(false);
    }
  }
  return (
    <div className="stack">
      <fieldset disabled={busy} className="box stack">
        <h2>{names[kind]}</h2>
        <label>
          Server URL
          <input
            value={c.base}
            disabled={!["custom", "ollama"].includes(kind)}
            onChange={(e) => {
              secret("");
              list([]);
              say("");
              update({ ...c, base: e.target.value });
            }}
          />
        </label>
        <small>
          {kind === "custom"
            ? "Enter the API base including /v1. Requires chat/completions. Model discovery requires /models."
            : kind === "ollama"
              ? "Use the Ollama server root for native chat, /api/generate for completion, or /v1 for a compatible gateway. Allow this app’s origin."
              : "Requests go directly to the provider. Browser access must be permitted."}
        </small>
        <label>
          API key {["custom", "ollama"].includes(kind) ? "(optional)" : ""}
          <input
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => {
              say("");
              secret(e.target.value);
            }}
          />
        </label>
        {kind === "ollama" && (
          <label>
            Request timeout (minutes)
            <input
              type="number"
              min={1}
              max={120}
              step={1}
              value={Number.isNaN(c.timeoutMinutes) ? "" : ollamaMinutes(c)}
              onChange={(e) =>
                update({ ...c, timeoutMinutes: e.target.valueAsNumber })
              }
            />
            <small>
              Allow 1–120 minutes for each connection test, generation or
              assistant request. Save to apply.
            </small>
          </label>
        )}
        <B onClick={() => run("test")}>
          <Cable />
          Test connection
        </B>
        <label>
          Model
          <input
            placeholder="Test connection or enter model ID"
            list="available-models"
            value={c.model}
            onChange={(e) => update({ ...c, model: e.target.value })}
          />
        </label>
        <datalist id="available-models">
          {models.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        {kind === "ollama" && (
          <>
            <label>
              Thinking mode
              <select
                value={c.thinking === "off" ? "off" : "default"}
                onChange={(e) =>
                  update({
                    ...c,
                    thinking: e.target.value as Config["thinking"],
                  })
                }
              >
                <option value="default">Use model default</option>
                <option value="off">Disable for native Ollama</option>
              </select>
              <small>
                If the model exhausts its token budget before answering, choose
                Disable and save the connection.
              </small>
            </label>
            <label>
              Output token limit
              <select
                value={c.outputTokens ?? 4096}
                onChange={(e) =>
                  update({ ...c, outputTokens: Number(e.target.value) })
                }
              >
                {[1024, 2048, 4096, 8192, 16384].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label className="row">
              <input
                type="checkbox"
                checked={c.stream ?? false}
                onChange={(e) => update({ ...c, stream: e.target.checked })}
              />
              Request streaming responses
            </label>
          </>
        )}
        {(kind === "ollama" || kind === "gemini") && (
          <>
            <B disabled={!c.model.trim()} onClick={() => run("sample")}>
              Test model
            </B>
            <small>
              Sends a short JSON check to the selected model without any
              template data.
            </small>
          </>
        )}
        {kind !== "anthropic" && (
          <label className="row">
            <input
              type="checkbox"
              checked={c.json}
              onChange={(e) => update({ ...c, json: e.target.checked })}
            />
            Request JSON mode
          </label>
        )}
        <label className="row">
          <input
            type="checkbox"
            checked={primary}
            onChange={(e) => mark(e.target.checked)}
          />
          Default provider
        </label>
        <div className="row wrap">
          <B variant="default" onClick={() => run("save")}>
            Save connection
          </B>
          {current && (
            <B onClick={() => run("delete")}>
              <Trash2 />
              Remove
            </B>
          )}
        </div>
        <p role="status">{busy && !status ? "Working…" : status}</p>
      </fieldset>
      {busy && testing.current && (
        <Waiting config={c} cancel={() => testing.current?.abort()} />
      )}
    </div>
  );
}
export function SelectModel({
  value,
  on,
}: {
  value?: Config;
  on: (v: Config) => void;
}) {
  const data = useConfigs();
  if (!data?.list.length)
    return (
      <Link className="accent" to="/providers">
        Configure your first provider →
      </Link>
    );
  return (
    <>
      <label>
        Provider
        <select
          value={value?.kind ?? ""}
          onChange={(e) =>
            on(data.list.find((v) => v.kind === e.target.value)!)
          }
        >
          <option disabled value="">
            Choose provider
          </option>
          {data.list.map((v) => (
            <option value={v.kind} key={v.kind}>
              {names[v.kind]}
            </option>
          ))}
        </select>
      </label>
      {value && (
        <>
          <label>
            Model
            <input
              value={value.model}
              onChange={(e) => on({ ...value, model: e.target.value })}
            />
          </label>
          <small>
            Requests go to {endpoint(value)}.{" "}
            <Link className="accent" to="/providers">
              Manage connections
            </Link>
          </small>
        </>
      )}
    </>
  );
}
