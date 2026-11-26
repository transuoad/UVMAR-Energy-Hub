import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

// Stateless signed challenges; only used tokens are retained, bounded by the
// issuance/submission limits and their ten-minute expiry. One API process only.
export function createChallengeService(secret = randomBytes(32).toString("hex"), now = Date.now) {
  const used = new Map<string, number>();
  const sign = (value: string) => createHmac("sha256", secret).update(value).digest("hex");
  function prune() {
    for (const [key, expires] of used) if (expires <= now()) used.delete(key);
  }
  return {
    issue() {
      prune();
      const a = randomInt(1, 10);
      const b = randomInt(1, 10);
      const payload = `${randomBytes(16).toString("hex")}.${now()}.${a + b}`;
      // The answer is signed, not exposed in the token.
      const publicPart = payload.slice(0, payload.lastIndexOf("."));
      return { question: `What is ${a} plus ${b}?`, token: `${publicPart}.${sign(payload)}` };
    },
    consume(token: string, answer: string) {
      prune();
      const [nonce, issuedAt, signature, extra] = token.split(".");
      const issued = Number(issuedAt);
      if (extra || !/^[a-f0-9]{32}$/.test(nonce ?? "") || !/^[a-f0-9]{64}$/.test(signature ?? "") ||
        !Number.isFinite(issued) || now() - issued < 2000 || now() - issued > 600000 || used.has(nonce)) return false;
      const expected = sign(`${nonce}.${issuedAt}.${answer.trim()}`);
      if (!timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))) return false;
      used.set(nonce, issued + 600000);
      return true;
    },
  };
}
