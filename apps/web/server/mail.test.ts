import { it, expect } from "vitest";
import type { IncomingMessage } from "node:http";
import { mailRequest } from "../src/services/mail";
import { transportOptions, localRequest } from "./mail";
const server = {
  host: "smtp.gmail.com",
  port: 465,
  user: "tester@example.com",
  password: "synthetic",
  security: "tls" as const,
};
it("requires authenticated TLS for real providers and forbids credentials on capture", () => {
  const valid = (values: object) =>
    mailRequest.safeParse({
      action: "verify",
      server: { ...server, ...values },
    }).success;
  expect(valid({})).toBe(true);
  expect(valid({ port: 587, security: "starttls" })).toBe(true);
  for (const bad of [
    { host: "mail.example.org/path" },
    { password: "" },
    { port: 65536 },
    { security: "capture" },
    { host: "127.0.0.1", port: 1025, security: "capture" },
    { port: 587 },
  ])
    expect(valid(bad)).toBe(false);
  expect(transportOptions(server)).toMatchObject({
    secure: true,
    tls: { rejectUnauthorized: true },
    disableFileAccess: true,
    disableUrlAccess: true,
    logger: false,
    debug: false,
  });
  expect(
    transportOptions({ ...server, security: "starttls", port: 587 }),
  ).toMatchObject({ requireTLS: true, secure: false });
});
it("blocks nonlocal and cross-origin mail requests", () => {
  const req = (headers: object = {}, remoteAddress = "127.0.0.1") =>
    localRequest({
      socket: { remoteAddress },
      headers: {
        host: "localhost:5173",
        origin: "http://localhost:5173",
        "content-type": "application/json",
        "x-templora-mail": "1",
        "sec-fetch-site": "same-origin",
        ...headers,
      },
    } as unknown as IncomingMessage);
  expect(req()).toBe(true);
  expect(req({}, "192.0.2.2")).toBe(false);
  for (const bad of [
    { host: "other.example", origin: "http://other.example" },
    { origin: "https://other.example" },
    { "sec-fetch-site": "cross-site" },
    { "x-templora-mail": undefined },
  ])
    expect(req(bad)).toBe(false);
});
it("accepts only one message and excludes arbitrary headers or attachments", () => {
  const data = {
    server,
    action: "send",
    from: "from@example.com",
    to: "inbox@example.com",
    subject: "Example",
    html: "<p>Hi</p>",
    text: "Hi",
  };
  expect(mailRequest.safeParse(data).success).toBe(true);
  for (const bad of [
    { bcc: "extra@example.com" },
    { attachments: [] },
    { to: "a@example.com,b@example.com" },
    { subject: "hello\r\nBcc: other@example.com" },
    { from: "bad" },
  ])
    expect(mailRequest.safeParse({ ...data, ...bad }).success).toBe(false);
});
