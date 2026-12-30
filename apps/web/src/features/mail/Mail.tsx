import {
  savedMail,
  saveSettings,
  storageMode,
  type Profile,
} from "../../services/settings";
import { useState, useRef } from "react";
import { create } from "zustand";
import { Send, Plug, Mail, Trash2 } from "lucide-react";
import { B, Modal } from "../../components/ui";
import { mailPath, mailRequest, type MailRequest } from "../../services/mail";
import { desktop } from "../../services/desktop";
import { render } from "../preview/Preview";
import type { Design, Palette } from "@arunraj.today/templora-core/design";

const fresh: Profile = {
  provider: "gmail",
  from: "",
  to: "",
  server: {
    host: "smtp.gmail.com",
    port: 465,
    security: "tls",
    user: "",
    password: "",
  },
};

const useSession = create<{ profile?: Profile; set: (p: Profile) => void }>(
  (set) => ({ set: (profile) => set({ profile }) }),
);
type Target = { doc: Design; p: Palette; localImages?: boolean };
const available =
  !desktop && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
async function submit(data: MailRequest) {
  const parsed = mailRequest.safeParse(data);
  if (!parsed.success)
    throw Error("Check the server, port, credentials and email addresses.");
  let res: Response;
  try {
    res = await fetch(mailPath, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Templora-Mail": "1" },
      body: JSON.stringify(parsed.data),
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(75000),
    });
  } catch {
    throw Error(
      "No response from the local mail service. Check your inbox before retrying a send.",
    );
  }
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Run Templora with pnpm dev to enable local SMTP testing.");
  const { message } = await res.json();
  if (!res.ok) throw Error(message);
  return String(message);
}
function MailForm({ target }: { target?: Target }) {
  const { profile = savedMail ?? fresh, set } = useSession();
  const { provider, from, to, server } = profile;
  const [busy, wait] = useState(""),
    [status, say] = useState(""),
    [error, fail] = useState("");
  const [review, prepare] =
    useState<Extract<MailRequest, { action: "send" }>>();
  const pending = useRef(false);
  const gmail = provider === "gmail",
    local = provider === "local";
  const update = (next: Profile) => {
    prepare(undefined);
    say("");
    fail("");
    set(next);
  };
  function change(values: Partial<Profile["server"]>) {
    update({ ...profile, server: { ...server, ...values } });
  }
  function select(key: Profile["provider"]) {
    const settings =
      key === "local"
        ? {
            ...fresh.server,
            host: "127.0.0.1",
            security: "capture" as const,
            port: 1025,
          }
        : key === "smtp"
          ? {
              ...fresh.server,
              host: "",
              port: 587,
              security: "starttls" as const,
            }
          : fresh.server;
    update({ ...profile, provider: key, server: settings });
  }
  async function run(action: "verify" | "review" | "send" | "save" | "clear") {
    if (pending.current) return;
    pending.current = true;
    wait(action);
    say("");
    fail("");
    try {
      if (action === "clear") {
        await saveSettings((data) => {
          delete data.mail;
        });
        update(fresh);
        say("Saved mail settings cleared.");
        return;
      }
      const auth = {
        ...server,
        user: local ? "" : server.user.trim() || from.trim(),
        password: gmail ? server.password.replace(/\s/g, "") : server.password,
      };
      const validated = mailRequest.safeParse({
        action: "verify",
        server: auth,
      });
      if (!validated.success)
        throw Error(
          "Enter a valid SMTP host, port, username and password. For Gmail use your address and an app password.",
        );
      if (action === "save") {
        await saveSettings((data) => {
          data.mail = profile;
        });
        say("Mail settings saved.");
      } else if (action === "verify") say(await submit(validated.data));
      else if (action === "review" && target) {
        if (target.localImages)
          throw Error(
            "Replace local images with public HTTPS URLs before testing.",
          );
        const content = await render(target.doc, target.p);
        const data = mailRequest.safeParse({
          action: "send",
          server: auth,
          from: from.trim(),
          to: to.trim(),
          ...content,
        });
        if (!data.success || data.data.action !== "send")
          throw Error(
            "Enter one valid From and To address and check the rendered message size.",
          );
        prepare(data.data);
      } else if (action === "send" && review) {
        prepare(undefined);
        say(await submit(review));
      }
    } catch (e) {
      fail(e instanceof Error ? e.message : "Mail test failed.");
    } finally {
      wait("");
      pending.current = false;
    }
  }
  if (!available)
    return (
      <p role="alert">
        Mail testing needs the local Node server. Run <code>pnpm dev</code> and
        open the localhost address it prints.
      </p>
    );
  return (
    <div className="stack mailForm">
      {target && (
        <div>
          <strong>{target.doc.name}</strong>
          <p>
            Uses the current theme and preview values. Only test with an inbox
            you have permission to use.
          </p>
        </div>
      )}
      {review ? (
        <div className="stack box">
          <h3>Review test email</h3>
          <dl>
            {[
              ["Server", review.server.host],
              ["From", review.from],
              ["To", review.to],
              ["Subject", "[Test] " + review.subject],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <details>
            <summary>Plain-text preview</summary>
            <pre>{review.text}</pre>
          </details>
          <div className="row wrap">
            <B onClick={() => prepare(undefined)}>Back</B>
            <B variant="default" onClick={() => run("send")}>
              <Send />
              Send test email
            </B>
          </div>
        </div>
      ) : (
        <>
          <fieldset disabled={!!busy} className="stack">
            <label>
              Mail provider
              <select
                value={provider}
                onChange={(e) => select(e.target.value as Profile["provider"])}
              >
                <option value="gmail">Gmail</option>
                <option value="smtp">Custom SMTP</option>
                <option value="local">Local inbox (Mailpit / MailHog)</option>
              </select>
            </label>
            <div className="mailPair">
              <label>
                From address
                <input
                  type="email"
                  value={from}
                  placeholder="sender@example.com"
                  onChange={(e) =>
                    update({
                      ...profile,
                      from: e.target.value,
                      server: {
                        ...server,
                        password: gmail || !server.user ? "" : server.password,
                      },
                    })
                  }
                />
              </label>
              <label>
                To address
                <input
                  type="email"
                  value={to}
                  placeholder="test@example.com"
                  onChange={(e) => update({ ...profile, to: e.target.value })}
                />
              </label>
            </div>
            {gmail ? (
              <small>
                smtp.gmail.com · TLS on port 465. Sign in with the From address
                and a{" "}
                <a
                  className="accent"
                  href="https://support.google.com/accounts/answer/185833"
                  target="_blank"
                  rel="noreferrer"
                >
                  Google app password
                </a>
                . Never enter your normal Gmail password.
              </small>
            ) : (
              <>
                <div className="mailPair">
                  <label>
                    SMTP host
                    <input
                      disabled={local}
                      value={server.host}
                      placeholder="smtp.example.com"
                      onChange={(e) =>
                        change({ host: e.target.value, password: "" })
                      }
                    />
                  </label>
                  <label>
                    SMTP port
                    <input
                      type="number"
                      min={1}
                      max={65535}
                      value={server.port || ""}
                      onChange={(e) =>
                        change({ port: Number(e.target.value), password: "" })
                      }
                    />
                  </label>
                </div>
                {local ? (
                  <small>
                    Only for a local SMTP capture server at 127.0.0.1. Uses no
                    password or encryption. Run the capture service separately.
                  </small>
                ) : (
                  <div className="mailPair">
                    <label>
                      Encryption
                      <select
                        value={server.security}
                        onChange={(e) =>
                          change({
                            security: e.target.value as "tls" | "starttls",
                            port: e.target.value === "tls" ? 465 : 587,
                            password: "",
                          })
                        }
                      >
                        <option value="starttls">STARTTLS</option>
                        <option value="tls">TLS on connect</option>
                      </select>
                    </label>
                    <label>
                      SMTP username
                      <input
                        value={server.user}
                        autoComplete="off"
                        placeholder={from || "Defaults to From address"}
                        onChange={(e) =>
                          change({ user: e.target.value, password: "" })
                        }
                      />
                    </label>
                  </div>
                )}
              </>
            )}
            {!local && (
              <label>
                {gmail ? "Gmail app password" : "SMTP password"}
                <input
                  type="password"
                  autoComplete="new-password"
                  value={server.password}
                  onChange={(e) => change({ password: e.target.value })}
                />
              </label>
            )}
            <small>
              Save to remember this account and password in {storageMode}. Saved
              credentials are encrypted. Use only a trusted device and server.
            </small>
            <div className="row wrap">
              <B onClick={() => run("verify")}>
                <Plug />
                Verify connection
              </B>
              <B onClick={() => run("save")}>Save mail settings</B>
              <B onClick={() => run("clear")}>
                <Trash2 />
                Clear
              </B>
              {target && (
                <B variant="default" onClick={() => run("review")}>
                  <Mail />
                  Review test
                </B>
              )}
            </div>
          </fieldset>
        </>
      )}
      {error && (
        <p role="alert" className="danger">
          {error}
        </p>
      )}
      {(busy || status) && (
        <p role="status">
          {busy === "verify"
            ? "Checking connection…"
            : busy === "review"
              ? "Rendering preview…"
              : busy === "send"
                ? "Submitting to SMTP…"
                : status}
        </p>
      )}
    </div>
  );
}
export function MailSettings() {
  return (
    <div className="stack">
      <div>
        <h1>Test email</h1>
        <p>Check a mail server with Nodemailer. Verification sends no email.</p>
      </div>
      <section className="box" style={{ maxWidth: 720 }}>
        <MailForm />
      </section>
      <p>
        Open any template preview or editor and choose Test email to review and
        send one message.
      </p>
    </div>
  );
}
export function TestMail(target: Target) {
  const [open, show] = useState(false);
  return (
    <>
      <B size="sm" onClick={() => show(true)}>
        <Send />
        Test email
      </B>
      {open && (
        <Modal title="Test email" close={() => show(false)}>
          <MailForm target={target} />
        </Modal>
      )}
    </>
  );
}
