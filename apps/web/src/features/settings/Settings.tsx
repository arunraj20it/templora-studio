import { useState } from "react";
import { B } from "../../components/ui";
import {
  storageMode,
  localService,
  preference,
  testMongo,
  saveSettings,
} from "../../services/settings";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../services/db";
import { presets } from "../../lib/catalog";
import { fail } from "../../components/ui";
export function Settings() {
  const mode = useLiveQuery(() => db.prefs.get("mode"))?.value ?? "light";
  const theme = useLiveQuery(() => db.prefs.get("theme"))?.value;
  const choices = [
    ...presets,
    ...(useLiveQuery(() => db.themes.toArray()) ?? []),
  ];
  return (
    <div className="stack max-w-xl">
      <h1>Settings</h1>
      <div className="box stack">
        <label>
          Appearance
          <select
            value={mode}
            onChange={(e) => preference("mode", e.target.value).catch(fail)}
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <label>
          Default theme for new designs
          <select
            value={theme ?? "harbor"}
            onChange={(e) => preference("theme", e.target.value).catch(fail)}
          >
            {choices.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="box stack">
        <Storage />
      </div>
      <div className="box stack">
        <h2>Local workspace</h2>
        <p>
          Drafts, versions, themes and assets are stored in this browser. Export
          designs and themes before clearing site data or switching devices.
        </p>
        <h3>Editor shortcuts</h3>
        <p>
          Ctrl or ⌘ + S saves. Ctrl or ⌘ + Z undoes. Add Shift to redo. Delete
          removes a selected block outside text fields.
        </p>
      </div>
    </div>
  );
}

function Storage() {
  const [mongo, choose] = useState(storageMode === "MongoDB"),
    [url, type] = useState(""),
    [message, say] = useState(""),
    [busy, wait] = useState(false);
  async function run(test: boolean) {
    wait(true);
    say("");
    try {
      const uri = url.trim();
      if (mongo && !uri)
        throw Error("Enter a MongoDB URL to connect or change databases.");
      if (test) {
        await testMongo(uri);
        say("Connected. Read access confirmed. No settings changed.");
      } else {
        await saveSettings(() => {}, mongo ? uri : "");
        type("");
        say("Settings saved to " + storageMode + ".");
      }
    } catch (e) {
      say(e instanceof Error ? e.message : "Storage unavailable.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h2>Settings storage</h2>
      <p>
        Active · <strong>{storageMode}</strong>
      </p>
      <p>
        Appearance, default theme, AI connections and saved mail profiles are
        encrypted with a key held in this browser. Clearing site data removes
        the key. Use the same browser profile and address to reopen your
        settings.
      </p>
      {localService ? (
        <fieldset className="stack" disabled={busy}>
          <label>
            Storage location
            <select
              value={mongo ? "mongo" : "json"}
              onChange={(e) => {
                choose(e.target.value === "mongo");
                say("");
                type("");
              }}
            >
              <option value="json">Local JSON · default</option>
              <option value="mongo">MongoDB · local or Atlas</option>
            </select>
          </label>
          {mongo ? (
            <>
              <label>
                MongoDB connection URL
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="mongodb://127.0.0.1:27017/templora"
                  value={url}
                  onChange={(e) => {
                    type(e.target.value);
                    say("");
                  }}
                />
              </label>
              <small>
                Use a local MongoDB URL or an Atlas mongodb+srv URL. The
                database defaults to templora. The URL is encrypted in this
                browser.
              </small>
            </>
          ) : (
            <small>
              Saved under ~/.templora/settings on the local Studio server.
            </small>
          )}
          <small>
            Switching copies this browser’s current settings. The previous store
            keeps its encrypted copy.
          </small>
          <div className="row wrap">
            {mongo && <B onClick={() => run(true)}>Test database</B>}
            <B variant="default" onClick={() => run(false)}>
              Save storage
            </B>
          </div>
          <p role="status">{busy ? "Connecting…" : message}</p>
        </fieldset>
      ) : (
        <small>
          Run Studio on localhost with the Node server to use JSON or MongoDB
          storage.
        </small>
      )}
    </>
  );
}
