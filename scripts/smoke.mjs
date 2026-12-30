import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { packages } from "./packages.mjs";

const cwd = mkdtempSync(join(tmpdir(), "templora-"));
console.log("Isolated consumer", cwd);
const dependencies = Object.fromEntries(
  packages.map((p) => [p.name, "file:" + p.file.replaceAll("\\", "/")]),
);
writeFileSync(
  join(cwd, "package.json"),
  JSON.stringify({
    name: "local-consumer",
    private: true,
    type: "module",
    dependencies: {
      ...dependencies,
      nodemailer: "11.1.0",
      typescript: "5.9.3",
      "@types/node": "22.20.8",
    },
  }),
);
writeFileSync(
  join(cwd, "pnpm-workspace.yaml"),
  JSON.stringify({ overrides: dependencies }),
);
writeFileSync(
  join(cwd, "consumer.ts"),
  `import {Templora} from '@arunraj.today/templora-core'
import {renderEmail,createTransport} from '@arunraj.today/templora'
const sample=await renderEmail({template:"otp-verification",variables:{otp:"004591"},typography:{fontFamily:"Georgia"}})
const local=createTransport({streamTransport:true,buffer:true})
await local.sendMail({from:'test@example.com',to:'test@example.com',...sample})
import {templateSchema} from '@arunraj.today/templora-core/schema'
import {templates,previewData} from '@arunraj.today/templora-templates'
import {themes} from '@arunraj.today/templora-themes'
import {createTemploraTransport} from '@arunraj.today/templora-nodemailer'
import nodemailer from 'nodemailer'
const id=templateSchema.parse(templates[0]).id
const transporter=nodemailer.createTransport({streamTransport:true,buffer:true})
const client=createTemploraTransport({from:'test@example.com',transporter,templora:new Templora()})
const result=await client.send(id,{to:'test@example.com',data:previewData(id),theme:themes[0].id})
if(!result.message.toString().includes('multipart/alternative')) throw Error('Invalid MIME')
console.log('Consumer passed')
`,
);
const run = (...args) =>
  execFileSync(process.execPath, args, { cwd, stdio: "inherit" });
run(
  process.env.npm_execpath,
  "install",
  "--prefer-offline",
  "--ignore-scripts",
);
run(
  "node_modules/typescript/bin/tsc",
  "--strict",
  "--module",
  "nodenext",
  "--target",
  "es2022",
  "consumer.ts",
);
run("consumer.js");
