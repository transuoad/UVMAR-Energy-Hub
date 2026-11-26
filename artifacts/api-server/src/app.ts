import express, { type Express, type ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { contactRouter } from "./routes/contact";

export function trustedProxies(value: string | undefined): string[] | false {
  const proxies = (value ?? "").split(",").map((proxy) => proxy.trim()).filter(Boolean);
  return proxies.length ? proxies : false;
}

export function createApp(contact = contactRouter(), proxySetting = process.env.TRUSTED_PROXIES): Express {
const app = express();
app.disable("x-powered-by");
// Keep false unless the agency sets trusted proxy IPs/CIDRs explicitly.
app.set("trust proxy", trustedProxies(proxySetting));

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(helmet());
const origins = (process.env.ALLOWED_ORIGINS ?? "https://uvmar.in,https://www.uvmar.in")
  .split(",").map((origin) => origin.trim()).filter(Boolean);
if (process.env.NODE_ENV !== "production" && process.env.REPLIT_DEV_DOMAIN) {
  origins.push(`https://${process.env.REPLIT_DEV_DOMAIN}`);
}
app.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin && !origins.includes(origin)) {
    res.status(403).json({ error: "Origin not permitted." }); return;
  }
  next();
});
app.use(cors({ origin: origins, methods: ["GET", "POST"], allowedHeaders: ["Content-Type"] }));
app.use("/api", rateLimit({
  windowMs: 60000, limit: 100, standardHeaders: "draft-8", legacyHeaders: false,
  message: { error: "Too many requests." },
}));
app.use(express.json({ limit: "16kb" }));

app.use("/api", router);
app.use("/api", contact);
app.use("/api", (_req, res) => { res.status(404).json({ error: "Not found." }); });
const errors: ErrorRequestHandler = (err, req, res, _next) => {
  const status = err?.type === "entity.too.large" ? 413 : err instanceof SyntaxError ? 400 : 500;
  req.log.warn({ category: status }, "Request failed");
  res.status(status).json({ error: status === 413 ? "Request too large." : status === 400 ? "Invalid JSON." : "Request failed." });
};
app.use(errors);
return app;
}

export default createApp();
