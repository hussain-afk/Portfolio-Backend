/**
 * A tiny in-memory rate limiter.
 *
 * It keeps one counter per visitor + route. This is enough for a portfolio
 * API and it does not need an extra package. Counters clean themselves up
 * when the window ends, and the map is trimmed if it ever grows too large.
 */
const buckets = new Map();
const MAX_BUCKETS = 5000;

const cleanup = (now) => {
    if (buckets.size < MAX_BUCKETS) return;

    for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(key);
    }

    // Still too large (many active visitors): drop the oldest entries.
    if (buckets.size >= MAX_BUCKETS) {
        const overflow = buckets.size - MAX_BUCKETS + 1;
        let removed = 0;
        for (const key of buckets.keys()) {
            buckets.delete(key);
            removed += 1;
            if (removed >= overflow) break;
        }
    }
};

export const createRateLimit = ({
    windowMs = 15 * 60 * 1000,
    max = 30,
    message = 'Too many requests. Please try again later.',
    keyGenerator,
} = {}) => {
    return (req, res, next) => {
        const now = Date.now();
        cleanup(now);

        const key = keyGenerator
            ? keyGenerator(req)
            : `${req.ip || req.socket?.remoteAddress || 'unknown'}:${req.baseUrl}${req.path}`;

        let bucket = buckets.get(key);

        if (!bucket || bucket.resetAt <= now) {
            bucket = { count: 0, resetAt: now + windowMs };
            buckets.set(key, bucket);
        }

        bucket.count += 1;

        const remaining = Math.max(0, max - bucket.count);
        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', String(remaining));
        res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

        if (bucket.count > max) {
            const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
            res.setHeader('Retry-After', String(retryAfter));
            return res.status(429).json({ message });
        }

        return next();
    };
};

export default createRateLimit;
