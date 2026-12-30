const retries = 2;
function delayMs(value: string | null, attempt: number) {
  const fallback = 1000 * 2 ** attempt + Math.floor(Math.random() * 400);
  if (!value) return fallback;
  const requested = /^\d+$/.test(value)
    ? Number(value) * 1000
    : Date.parse(value) - Date.now();
  return Number.isNaN(requested) ? fallback : Math.max(requested, fallback);
}
function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", cancel);
      resolve();
    }, ms);
    function cancel() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", cancel, { once: true });
  });
}

// Retry only an explicit service unavailable response. A dropped connection
// does not tell us whether a generation was already processed.
export async function geminiRequest(
  send: () => Promise<Response>,
  signal: AbortSignal,
  budget: number,
  report?: (message: string) => void,
) {
  const deadline = Date.now() + budget;
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted();
    const response = await send();
    if (response.status !== 503) return response;
    await response.body?.cancel().catch(() => {});
    const delay = delayMs(response.headers.get("Retry-After"), attempt);
    if (attempt === retries || Date.now() + delay >= deadline) {
      throw Error(
        "Gemini is temporarily unavailable (HTTP 503). Try again later or select another available Gemini model.",
      );
    }
    report?.(
      "Gemini is temporarily unavailable (HTTP 503). Waiting " +
        (delay / 1000).toFixed(1) +
        " s before retry " +
        (attempt + 1) +
        " of " +
        retries +
        ".",
    );
    await pause(delay, signal);
    report?.("Retrying Gemini · " + (attempt + 1) + " of " + retries);
  }
}
