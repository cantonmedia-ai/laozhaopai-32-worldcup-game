import { createHash } from "node:crypto";

export function buildRateLimitFingerprint(ip: string, userAgent: string) {
  return createHash("sha256").update(`${ip}|${userAgent}`).digest("hex");
}
