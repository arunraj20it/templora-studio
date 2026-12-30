const field = document.querySelector("#search");
const results = document.querySelector("#results");
const topics = document.querySelector("#topics");
const status = document.querySelector("#count");
const catalog = JSON.parse(document.querySelector("#catalog").textContent);
field.hidden = false;
field.addEventListener("input", () => {
  const query = field.value.trim().toLowerCase().replaceAll("-", " ");
  topics.hidden = Boolean(query);
  results.replaceChildren();
  status.textContent = "";
  if (!query) return;
  const words = query.split(/\s+/);
  for (const [name, topic, url] of catalog) {
    const haystack = [name, topic, url]
      .join(" ")
      .toLowerCase()
      .replaceAll("-", " ");
    if (!words.every((word) => haystack.includes(word))) continue;
    const a = document.createElement("a");
    a.href = url;
    a.textContent = name;
    const subtitle = document.createElement("span");
    subtitle.textContent = topic;
    a.append(subtitle);
    results.append(a);
  }
  status.textContent = results.childElementCount
    ? results.childElementCount + " matching templates"
    : "No matches. Try a topic like billing or hiring.";
});
