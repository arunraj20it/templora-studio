import { useState, useEffect } from "react";
import { B } from "../../components/ui";
import { ollamaMinutes, type Config } from "./providers";
export function Waiting({
  config,
  cancel,
  status,
}: {
  config?: Config;
  cancel: () => void;
  status?: string;
}) {
  const [seconds, set] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(
      () => set(Math.floor((Date.now() - start) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="row spread">
      <small>
        {config?.kind === "ollama"
          ? "Waiting for Ollama · " + ollamaMinutes(config) + " min limit"
          : status || "Waiting for response"}{" "}
        · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}{" "}
        elapsed
      </small>
      <B onClick={cancel}>Cancel</B>
    </div>
  );
}
