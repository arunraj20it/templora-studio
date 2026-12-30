# @arunraj.today/templora-nodemailer

Install with `npm install @arunraj.today/templora-nodemailer nodemailer@11`. Use Node.js 22.13+ and ESM.

```js
import nodemailer from "nodemailer";
import { createTemploraTransport } from "@arunraj.today/templora-nodemailer";
const transporter = nodemailer.createTransport({
  streamTransport: true,
  buffer: true,
});
const mail = createTemploraTransport({
  transporter,
  from: "sender@example.com",
});
const result = await mail.sendOtpEmail({
  to: "user@example.com",
  data: { otp: "093142" },
  template: "otp-compact",
});
console.log(result.message.length);
```

This example creates MIME locally. Supply an SMTP transporter for delivery. Optionally pass a configured Templora instance as templora. Helpers sendOtpEmail, sendVerificationEmail, sendWelcomeEmail, sendPasswordResetEmail and sendOrderConfirmationEmail accept {to,data,template?,theme?}. Use send(templateId,{to,data,theme?}) for custom designs. Rendering and transport errors reject the promise.
