import { Templora } from "@arunraj.today/templora-core";
import { previewData, templates } from "@arunraj.today/templora-templates";
const studio = new Templora();
const cases = templates.map(({ id }) => [id, previewData(id)]);
const durations = [];
for (let round = 0; round <= 20; round++) {
  for (const [id, data] of cases) {
    const start = performance.now();
    await studio.render(id, data);
    if (round) durations.push(performance.now() - start);
  }
}
durations.sort((a, b) => a - b);
const percentile = (p) =>
  durations[Math.ceil(p * durations.length) - 1].toFixed(2);
console.log(
  durations.length,
  "warm sequential renders | median",
  percentile(0.5),
  "ms | p95",
  percentile(0.95),
  "ms",
);
