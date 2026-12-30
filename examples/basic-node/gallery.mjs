import { templates, templateTopics } from "@arunraj.today/templora-templates";
export function gallery() {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Templora Studio — Email previews</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f7f8fb;color:#18223a;font:15px Arial,sans-serif}main{max-width:1260px;margin:auto;padding:36px 4%}header{display:flex;align-items:center;gap:10px;font-weight:700;letter-spacing:-.4px;font-size:18px}svg{background:#473ad6;border-radius:10px;padding:6px}h1{font-size:clamp(32px,5vw,50px);letter-spacing:-.05em;margin:48px 0 10px}p{line-height:1.55;margin:0;color:#586580}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));gap:24px;margin:32px 0}article{background:white;border-radius:18px;overflow:hidden;border:1px solid #dce2ee}div{height:322px;overflow:hidden;background:#edf1f8}iframe{width:166.66%;height:540px;border:0;transform:scale(.6);transform-origin:top left;pointer-events:none}footer{padding:20px}small{text-transform:uppercase;letter-spacing:1.2px;color:#5446ca;font-size:11px;font-weight:bold}h2{margin:8px 0;font-size:21px;letter-spacing:-.6px}a{color:#4433c1;text-decoration:none;font-weight:bold;font-size:14px}a:hover{text-decoration:underline}nav{display:flex;gap:20px;margin-top:18px}
</style><main><header><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></svg>Templora Studio</header>
<h1>Email templates</h1><p>Browse the ${templates.length} built-in designs with sample data. Open a preview to see the full email.</p>
<input type="search" placeholder="Search by topic or scenario" aria-label="Search templates" style="width:min(100%,460px);padding:12px;margin-top:20px;border-radius:8px;border:1px solid #bec5dd;font:inherit"><section>${templates.map((t) => `<article><div><iframe loading="lazy" tabindex="-1" sandbox title="${t.name}" src="${t.id}.html"></iframe></div><footer><small>${templateTopics[t.id] ?? "Essentials"} · ${t.theme}</small><h2>${t.name}</h2><p>${t.description}</p><nav><a href="${t.id}.html">Full preview ↗</a><a href="${t.id}.txt">Plain text</a></nav></footer></article>`).join("")}</section></main><script>
const search = document.querySelector("input");
const entries = Array.from(document.querySelectorAll("article"),node=>[node,node.textContent.toLowerCase()]);
search.oninput=()=>{ const terms=search.value.toLowerCase().trim().split(/\\s+/); for(const [node,label] of entries) node.hidden=!terms.every(term=>label.includes(term)); };
</script></html>`;
}
