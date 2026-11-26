import assert from "node:assert/strict";
import { test } from "node:test";
import request from "supertest";
import { createApp, trustedProxies } from "../src/app";
import { contactRouter } from "../src/routes/contact";
import { createChallengeService } from "../src/lib/contact-challenge";
import { MailUnavailable, mailConfiguration, contactMessage } from "../src/lib/contact-mail";
import type { EnquiryInput } from "@workspace/api-zod";

const input = {
  name: "Website Visitor", email: "visitor@example.com", phone: "+91 90000 00000",
  leadGeneration: "quote", service: "rooftop", message: "Please arrange a solar consultation.",
  website: "",
};
function setup(deliver: (data: unknown) => Promise<void> = async () => {}) {
  let time = 1000000;
  const challenges = createChallengeService("test-only-key", () => time);
  const app = createApp(contactRouter(deliver, challenges));
  const challenge = () => {
    const value = challenges.issue();
    const numbers = value.question.match(/\d+/g)!.map(Number);
    time += 3000;
    return { challengeToken: value.token, challengeAnswer: String(numbers[0] + numbers[1]) };
  };
  return { app, challenge, advance: (ms: number) => { time += ms; } };
}

test("valid enquiry is acknowledged only after delivery resolves", async () => {
  let delivered = false;
  const { app, challenge } = setup(async () => { delivered = true; });
  const response = await request(app).post("/api/contact").send({ ...input, ...challenge() });
  assert.equal(response.status, 200);
  assert.equal(response.body.status, "accepted");
  assert.equal(delivered, true);
  assert.equal(response.headers["x-content-type-options"], "nosniff");
  assert.equal(response.headers["x-powered-by"], undefined);
});
test("unconfigured mail and delivery failures never return success", async () => {
  for (const [error, status] of [[new MailUnavailable(), 503], [new Error("private provider error"), 502]] as const) {
    const { app, challenge } = setup(async () => { throw error; });
    const response = await request(app).post("/api/contact").send({ ...input, ...challenge() });
    assert.equal(response.status, status);
    assert.match(response.body.error, /not sent/);
    assert.doesNotMatch(JSON.stringify(response.body), /private provider/);
  }
});
test("invalid fields, unknown keys and honeypot cannot send mail", async () => {
  let count = 0;
  const { app, challenge } = setup(async () => { count++; });
  for (const change of [{ email: "bad" }, { service: "fake" }, { message: "x".repeat(5001) }, { to: "other@example.com" }, { website: "bot" }]) {
    assert.equal((await request(app).post("/api/contact").send({ ...input, ...challenge(), ...change })).status, 400);
  }
  assert.equal(count, 0);
});
test("challenge is short-lived, delayed, signed and single use", () => {
  let now = 100000;
  const service = createChallengeService("test-key", () => now);
  const challenge = service.issue();
  const numbers = challenge.question.match(/\d+/g)!.map(Number);
  const answer = String(numbers[0] + numbers[1]);
  assert.equal(service.consume(challenge.token, answer), false);
  now += 3000;
  assert.equal(service.consume(challenge.token, "999"), false);
  assert.equal(service.consume(challenge.token + "tamper", answer), false);
  assert.equal(service.consume(challenge.token, answer), true);
  assert.equal(service.consume(challenge.token, answer), false);
  const expired = service.issue();
  now += 600001;
  assert.equal(service.consume(expired.token, answer), false);
});
test("disallowed origins are rejected and allowed origins receive narrow CORS headers", async () => {
  const { app } = setup();
  assert.equal((await request(app).get("/api/healthz").set("Origin", "https://hostile.example")).status, 403);
  const response = await request(app).get("/api/healthz").set("Origin", "https://uvmar.in");
  assert.equal(response.headers["access-control-allow-origin"], "https://uvmar.in");
  assert.equal(response.headers["access-control-allow-credentials"], undefined);
});
test("malformed and oversized JSON fail without exposing stack traces", async () => {
  const { app } = setup();
  const bad = await request(app).post("/api/contact").set("Content-Type", "application/json").send("{");
  assert.equal(bad.status, 400);
  const large = await request(app).post("/api/contact").send({ ...input, message: "x".repeat(17000) });
  assert.equal(large.status, 413);
  assert.equal(large.body.stack, undefined);
});
test("contact limiter rejects the sixth attempt", async () => {
  const { app } = setup();
  for (let index = 0; index < 5; index++) await request(app).post("/api/contact").send({});
  const limited = await request(app).post("/api/contact").send({});
  assert.equal(limited.status, 429);
  assert.ok(limited.headers["retry-after"]);
});
test("anonymous error reporting accepts categories, not private details", async () => {
  const { app } = setup();
  assert.equal((await request(app).post("/api/client-errors").send({ kind: "render" })).status, 204);
  assert.equal((await request(app).post("/api/client-errors").send({ kind: "render", message: "private" })).status, 400);
});

test("SMTP configuration fails closed and fixes the recipient and sender", () => {
  const config = {
    NODE_ENV: "production", CONTACT_CHALLENGE_SECRET: "test-only-challenge-secret-32-characters",
    SMTP_HOST: "smtp.example.com", SMTP_PORT: "587", SMTP_USER: "test", SMTP_PASSWORD: "test-only",
    SMTP_FROM: "website@example.com", CONTACT_RECIPIENT: "info@uvmar.in",
  };
  assert.throws(() => mailConfiguration({}), MailUnavailable);
  assert.throws(() => mailConfiguration({ ...config, SMTP_PORT: "25" }), MailUnavailable);
  assert.throws(() => mailConfiguration({ ...config, CONTACT_RECIPIENT: "other@example.com" }), MailUnavailable);
  assert.throws(() => mailConfiguration({ ...config, CONTACT_CHALLENGE_SECRET: "" }), MailUnavailable);
  const smtp = mailConfiguration(config);
  assert.equal(smtp.requireTLS, true);
  assert.equal(smtp.secure, false);
  assert.equal(smtp.disableFileAccess, true);
  assert.equal(mailConfiguration({ ...config, SMTP_PORT: "465" }).secure, true);
  const mail = contactMessage(input as EnquiryInput, config);
  assert.equal(mail.to, "info@uvmar.in");
  assert.equal(mail.from, config.SMTP_FROM);
  assert.equal(mail.replyTo, input.email);
  assert.ok(!("html" in mail) && !("attachments" in mail));
});

test("unset, empty and whitespace-only proxy settings keep trust disabled and API bootable", async () => {
  for (const setting of [undefined, "", " ", " \t , , \n "]) {
    assert.equal(trustedProxies(setting), false);
    const app = createApp(contactRouter(), setting);
    assert.equal(app.get("trust proxy"), false);
    assert.equal((await request(app).get("/api/healthz")).status, 200);
  }
  assert.deepEqual(trustedProxies(" 127.0.0.1 , , 10.0.0.0/8 "), ["127.0.0.1", "10.0.0.0/8"]);
});
