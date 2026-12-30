type Command = <T>(name: string, args: Record<string, unknown>) => Promise<T>;
const invoke =
  typeof window === "undefined"
    ? undefined
    : (window as Window & { __TAURI__?: { core: { invoke: Command } } })
        .__TAURI__?.core.invoke;
export const desktop = !!invoke;
export async function saveNative(
  name: string,
  content: string,
  projectId = "",
  saveAs = true,
) {
  if (!invoke) throw Error("Desktop file access unavailable");
  return invoke<boolean>("save_document", { name, content, projectId, saveAs });
}
