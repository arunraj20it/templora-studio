import express from "express";
import { Templora } from "@arunraj.today/templora-core";
import { previewData } from "@arunraj.today/templora-templates";
const app = express(),
  studio = new Templora();
app.get("/preview/:id", async (req, res) => {
  let data;
  try {
    data = previewData(req.params.id);
  } catch {
    return res.sendStatus(404);
  }
  res
    .set(
      "Content-Security-Policy",
      "sandbox; default-src 'none'; style-src 'unsafe-inline'",
    )
    .type("html")
    .send((await studio.render(req.params.id, data)).html);
});
app.listen(3030, "127.0.0.1", () =>
  console.log("http://127.0.0.1:3030/preview/welcome"),
);
