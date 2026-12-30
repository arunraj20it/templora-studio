import { preference, warning } from "../services/settings";
import { NavLink, Route, Routes, useLocation, Link } from "react-router-dom";
import {
  Coffee,
  Sparkles,
  Cable,
  LayoutDashboard,
  PanelsTopLeft,
  FolderOpen,
  Blocks,
  Palette,
  Image,
  Settings,
  HardDrive,
  PanelLeft,
  ChevronRight,
  Moon,
  Sun,
  Mail,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../services/db";
import { Settings as Preferences } from "../features/settings/Settings";
import { Library } from "../features/templates/Library";
import { MailSettings } from "../features/mail/Mail";
import { Icon } from "../components/ui";
const Assets = lazy(() =>
  import("../features/assets/Assets").then((m) => ({ default: m.Assets })),
);
const Themes = lazy(() =>
  import("../features/themes/Themes").then((m) => ({ default: m.Themes })),
);
const Components = lazy(() =>
  import("../features/components/Saved").then((m) => ({
    default: m.Components,
  })),
);
const Editor = lazy(() => import("../features/editor/Editor"));
const Generator = lazy(() =>
  import("../features/ai/Generator").then((m) => ({ default: m.Generator })),
);
const Providers = lazy(() =>
  import("../features/ai/Settings").then((m) => ({ default: m.AISettings })),
);
const pages = [
  ["", "Dashboard", LayoutDashboard],
  ["templates", "Templates", PanelsTopLeft],
  ["mine", "My templates", FolderOpen],
  ["components", "Components", Blocks],
  ["themes", "Themes", Palette],
  ["assets", "Assets", Image],
  ["generate", "AI generator", Sparkles],
  ["providers", "AI providers", Cable],
  ["mail", "Test email", Mail],
  ["settings", "Settings", Settings],
] as const;
export function App() {
  const path = useLocation().pathname.slice(1),
    [hide, toggle] = useState(innerWidth < 900);
  const dark = useLiveQuery(() => db.prefs.get("mode"))?.value === "dark";
  function switchMode() {
    void preference("mode", dark ? "light" : "dark").catch((e) =>
      alert(e.message),
    );
  }
  return (
    <div className={dark ? "dark" : ""}>
      {warning && (
        <p role="alert" className="danger">
          {warning}
        </p>
      )}
      <Routes>
        <Route
          path="/edit/:id"
          element={
            <Suspense fallback="Loading editor…">
              <Editor />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <div className={"shell " + (hide ? "collapsed" : "")}>
              <aside className="side">
                <Link to="/" className="word">
                  <img
                    className="logo"
                    src="/templora.svg"
                    width="36"
                    height="36"
                    alt=""
                  />
                  Templora <b>Studio</b>
                </Link>
                {pages.map(([route, label, I], i) => (
                  <div key={route}>
                    {(i === 0 || i === 3) && (
                      <h4>{i ? "Library" : "Workspace"}</h4>
                    )}
                    <NavLink
                      to={"/" + route}
                      end
                      onClick={() => {
                        if (innerWidth < 900) toggle(true);
                      }}
                    >
                      <I />
                      {label}
                    </NavLink>
                  </div>
                ))}
                <div className="local row">
                  <HardDrive />
                  <div>
                    <strong>Local workspace</strong>
                    <small>Stored in this browser</small>
                  </div>
                </div>
                <a
                  className="coffee-link row"
                  href="https://buymeacoffee.com/arunraj.today"
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Support Templora Studio on Buy Me a Coffee (opens in a new tab)"
                >
                  Buy me a coffee
                  <Coffee aria-hidden="true" />
                </a>
              </aside>
              <div className="min-w-0">
                <header className="row spread">
                  <div className="row">
                    <Icon title="Toggle sidebar" onClick={() => toggle(!hide)}>
                      <PanelLeft />
                    </Icon>
                    <span className="crumb">Workspace</span>
                    <ChevronRight />
                    {pages.find((p) => p[0] === path)?.[1]}
                  </div>
                  <Icon title="Toggle appearance" onClick={switchMode}>
                    {dark ? <Sun /> : <Moon />}
                  </Icon>
                </header>
                <main>
                  <Suspense fallback="Loading…">
                    {warning && (
                      <p role="alert" className="danger">
                        {warning}
                      </p>
                    )}
                    <Routes>
                      <Route path="/" element={<Library page="home" />} />
                      <Route
                        path="/templates"
                        element={<Library page="templates" />}
                      />
                      <Route path="/mine" element={<Library page="mine" />} />
                      <Route path="/assets" element={<Assets />} />
                      <Route path="/themes" element={<Themes />} />
                      <Route path="/components" element={<Components />} />
                      <Route path="/generate" element={<Generator />} />
                      <Route path="/providers" element={<Providers />} />
                      <Route path="/mail" element={<MailSettings />} />
                      <Route path="/settings" element={<Preferences />} />
                    </Routes>
                  </Suspense>
                </main>
              </div>
            </div>
          }
        />
      </Routes>
    </div>
  );
}
