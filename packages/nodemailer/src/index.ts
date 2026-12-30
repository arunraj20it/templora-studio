import type { Transporter } from "nodemailer";
import { Templora, type Data } from "@arunraj.today/templora-core";
export interface Message {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
}
export interface Delivery {
  to: string;
  data: Data;
  template?: string;
  theme?: string;
}
export function createTemploraTransport<T>(options: {
  transporter: Transporter<T> | { sendMail(message: Message): Promise<T> };
  from: string;
  templora?: Templora;
}) {
  const studio = options.templora ?? new Templora();
  async function send(template: string, { to, data, theme }: Delivery) {
    if (
      ![to, options.from].every(
        (address) =>
          typeof address === "string" &&
          address.trim() &&
          !/[\r\n]/.test(address),
      )
    )
      throw new Error("Invalid sender or recipient");
    const email = await studio.render(template, data, { theme });
    return options.transporter.sendMail({ from: options.from, to, ...email });
  }
  const helper = (id: string) => (request: Delivery) =>
    send(request.template ?? id, request);
  return {
    send,
    sendOtpEmail: helper("otp-verification"),
    sendWelcomeEmail: helper("welcome"),
    sendPasswordResetEmail: helper("password-reset"),
    sendVerificationEmail: helper("account-verification"),
    sendOrderConfirmationEmail: helper("order-confirmation"),
  };
}
