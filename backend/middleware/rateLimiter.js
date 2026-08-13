const rateLimit = require('express-rate-limit');
const { Redis } = require('@upstash/redis');

// Architecture Note:
// Upstash Redis is used for production distributed rate limiting across Vercel/Render deployments.
// If Redis credentials are omitted, it gracefully defaults to express-rate-limit in-memory storage.

const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

let redisClient = null;
if (redisUrl && redisToken) {
  try {
    redisClient = new Redis({
      url: redisUrl,
      token: redisToken,
    });
    console.log('[RateLimiter] Upstash Redis connected successfully');
  } catch (err) {
    console.warn('[RateLimiter] Failed to initialize Upstash Redis, falling back to memory rate limiter:', err.message);
  }
}

// Memory fallback store map
const memoryStore = new Map();

const createUpstashOrMemoryLimiter = (options = { windowMs: 15 * 60 * 1000, max: 10, prefix: 'rl' }) => {
  return async (req, res, next) => {
    const ip = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
    const key = `${options.prefix}:${ip}`;

    if (redisClient) {
      try {
        const count = await redisClient.incr(key);
        if (count === 1) {
          await redisClient.expire(key, Math.ceil(options.windowMs / 1000));
        }

        if (count > options.max) {
          return res.status(429).json({
            error: 'Too many requests, please slow down. Rate limit exceeded.',
            retryAfterSeconds: Math.ceil(options.windowMs / 1000),
          });
        }
        return next();
      } catch (redisErr) {
        console.warn('[RateLimiter] Upstash error, using standard fallback:', redisErr.message);
      }
    }

    // Memory Fallback
    const now = Date.now();
    const record = memoryStore.get(key) || { count: 0, resetTime: now + options.windowMs };

    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + options.windowMs;
    } else {
      record.count += 1;
    }

    memoryStore.set(key, record);

    if (record.count > options.max) {
      return res.status(429).json({
        error: 'Too many requests. Please try again in a few minutes.',
      });
    }

    next();
  };
};

const authRateLimiter = createUpstashOrMemoryLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 attempts
  prefix: 'auth_rl',
});

const scanRateLimiter = createUpstashOrMemoryLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 15, // 15 scans per minute
  prefix: 'scan_rl',
});

module.exports = {
  authRateLimiter,
  scanRateLimiter,
};
