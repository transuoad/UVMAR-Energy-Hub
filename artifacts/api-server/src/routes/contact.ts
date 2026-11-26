import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  SubmitContactBody, SubmitContactResponse, GetContactChallengeResponse, ReportClientErrorBody,
} from "@workspace/api-zod";
import { createChallengeService } from "../lib/contact-challenge";
import { deliverContact, MailUnavailable } from "../lib/contact-mail";

export function contactRouter(
  deliver = deliverContact,
  challenges = createChallengeService(process.env.CONTACT_CHALLENGE_SECRET),
) {
  const router = Router();
  const limit = (max: number) => rateLimit({
    windowMs: 15 * 60 * 1000, limit: max, standardHeaders: "draft-8", legacyHeaders: false,
    message: { error: "Too many attempts. Please try again in 15 minutes or email info@uvmar.in." },
  });
  router.get("/contact/challenge", limit(30), (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json(GetContactChallengeResponse.parse(challenges.issue()));
  });
  router.post("/contact", limit(5), async (req, res): Promise<void> => {
    res.setHeader("Cache-Control", "no-store");
    if (!req.is("application/json")) {
      res.status(400).json({ error: "JSON request required." }); return;
    }
    const parsed = SubmitContactBody.strict().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Please check all enquiry fields." }); return;
    }
    const data = parsed.data;
    if (data.website !== "" || !data.name.trim() || data.message.trim().length < 10 ||
      /[\r\n]/.test(data.name + data.email + data.phone) ||
      !challenges.consume(data.challengeToken, data.challengeAnswer)) {
      res.status(400).json({ error: "Please refresh the verification question and try again." }); return;
    }
    try {
      await deliver(data);
      res.json(SubmitContactResponse.parse({ status: "accepted" }));
    } catch (error) {
      const unavailable = error instanceof MailUnavailable;
      // Never log the payload, provider error, email address or message contents.
      req.log.warn({ category: unavailable ? "mail_unconfigured" : "mail_failed" }, "Enquiry not sent");
      res.status(unavailable ? 503 : 502).json({
        error: "Your enquiry was not sent. Please email info@uvmar.in directly or try again later.",
      });
    }
  });
  router.post("/client-errors", limit(10), (req, res) => {
    const parsed = ReportClientErrorBody.strict().safeParse(req.body);
    if (!parsed.success) { res.status(400).json({ error: "Invalid report." }); return; }
    req.log.warn({ category: parsed.data.kind }, "Website error reported");
    res.sendStatus(204);
  });
  return router;
}
