import { initialize } from "./services/settings";
import "@fontsource-variable/inter";
import "./styles/base.css";
import { createRoot } from "react-dom/client";
import { desktop } from "./services/desktop";
import { BrowserRouter, HashRouter } from "react-router-dom";
import { App } from "./app/App";
const Router = desktop ? HashRouter : BrowserRouter;
void initialize().then(() =>
  createRoot(document.getElementById("root")!).render(
    <Router>
      <App />
    </Router>,
  ),
);
