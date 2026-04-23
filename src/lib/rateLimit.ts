type Bucket = {
  resetAt: number;
  count: number;
};

const buckets = new Map<string, Bucket>();

export function rateLimitOrThrow(params: {
  ip: string;
  limit: number; // max request per window
  windowMs: number;
}): { remaining: number; resetAt: number } {
  const { ip, limit, windowMs } = params;
  const now = Date.now();

  const existing = buckets.get(ip);
  if (!existing || now >= existing.resetAt) {
    const resetAt = now + windowMs;
    buckets.set(ip, { resetAt, count: 1 });
    return { remaining: limit - 1, resetAt };
  }

  if (existing.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    const err = new Error("RATE_LIMITED");
    (err as any).status = 429;
    (err as any).retryAfterSec = retryAfterSec;
    throw err;
  }

  existing.count += 1;
  buckets.set(ip, existing);
  return { remaining: limit - existing.count, resetAt: existing.resetAt };
}

// Best-effort cleanup agar map tidak tumbuh terus.
setInterval(() => {
  const now = Date.now();
  for (const [ip, bucket] of buckets.entries()) {
    if (now >= bucket.resetAt) buckets.delete(ip);
  }
}, 60_000).unref?.();

