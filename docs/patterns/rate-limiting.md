# Rate Limiting & DoS Prevention Pattern

## Overview

Rate limiting protects against brute force attacks, denial of service (DoS), and abuse. This document explains implementation strategies.

## Types of Attacks

### Brute Force Attack

```
1. Attacker tries many password combinations
2. 100 requests/second to /api/login
3. No protection = account compromised
```

### Denial of Service (DoS)

```
1. Attacker floods endpoint with requests
2. Server resources exhausted
3. Legitimate users get 503 errors
```

### Distributed DoS (DDoS)

```
1. Many IPs send requests simultaneously
2. Harder to detect (not single IP)
3. Rate limit per IP still helps
```

## Implementation

### 1. Global Rate Limiter

**Basic setup** (`middleware/security.ts`):
```typescript
import rateLimit from 'express-rate-limit';

export const createRateLimiter = (
  windowMs: number = 15 * 60 * 1000,  // 15 minutes
  max: number = 100                     // 100 requests
) => {
  return rateLimit({
    windowMs,
    max,
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,               // Return info in `RateLimit-*` headers
    legacyHeaders: false,
    skip: (req) => {
      // Skip rate limiting for health checks
      return req.path === '/health';
    }
  });
};
```

**Application** (`index.ts`):
```typescript
app.use(createRateLimiter());  // 100 req/15 min per IP
```

### 2. Endpoint-Specific Limits

**Strict limits for sensitive endpoints**:
```typescript
// Strict limit on login (prevent brute force)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 5,                     // 5 attempts
  message: 'Too many login attempts. Try again in 15 minutes.'
});

app.post('/api/auth/login', loginLimiter, authController.login);

// Strict limit on password change
const passwordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,   // 1 hour
  max: 3,                     // 3 attempts
  message: 'Too many password attempts. Try again in 1 hour.'
});

app.post('/api/auth/change-password', passwordLimiter, authController.changePassword);

// Relaxed limit on general API
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,        // 1 minute
  max: 60                     // 60 requests
});

app.get('/api/data', apiLimiter, getDataController);
```

### 3. Skip Conditions

```typescript
const limiter = rateLimit({
  skip: (req, res) => {
    // Skip health checks
    if (req.path === '/health') return true;

    // Skip authenticated users (trust them more)
    if (req.user && req.user.id) return false;

    // Skip whitelisted IPs
    const whitelist = ['127.0.0.1', '::1'];
    return whitelist.includes(req.ip);
  }
});
```

### 4. Custom Key Generator

**Default: IP address**

```typescript
const limiter = rateLimit({
  keyGenerator: (req, res) => {
    // Rate limit by user ID if authenticated
    if (req.user) {
      return req.user.id;
    }
    // Fall back to IP
    return req.ip;
  }
});
```

### 5. Store for Distributed Systems

**In-memory (development)**:
```typescript
// Default - single server only
const limiter = rateLimit({
  // Uses in-memory store
});
```

**Redis (production)**:
```typescript
import RedisStore from 'rate-limit-redis';
import redis from 'redis';

const redisClient = redis.createClient();

const limiter = rateLimit({
  store: new RedisStore({
    client: redisClient,
    prefix: 'rate-limit:'
  }),
  windowMs: 15 * 60 * 1000,
  max: 100
});

app.use(limiter);
```

## Rate Limiting Strategy

### Tiered Approach

| Endpoint | Window | Limit | Purpose |
|----------|--------|-------|---------|
| `/login` | 15 min | 5 | Brute force prevention |
| `/register` | 1 hour | 3 | Spam prevention |
| `/password-reset` | 1 hour | 3 | Password reset abuse |
| `/api/data` | 1 min | 60 | General DoS |
| `/api/export` | 1 min | 5 | Resource intensive |
| `/health` | 1 min | ∞ | No limit |

### Progressive Throttling

```typescript
// First 5 requests: normal
// Next 5 requests: add 1 second delay
// Next 5 requests: add 5 second delay
// After 15 requests: block for 15 minutes

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  handler: (req, res, options) => {
    const retryAfter = req.rateLimit.resetTime;
    const attemptsLeft = Math.max(0, options.max - req.rateLimit.current);
    
    res.status(429).json({
      message: options.message,
      attemptsLeft,
      retryAfter
    });
  }
});
```

## Response Handling

### Standard Response

```typescript
HTTP/1.1 429 Too Many Requests
RateLimit-Limit: 100
RateLimit-Remaining: 0
RateLimit-Reset: 1640000000
Retry-After: 300

{
  "message": "Too many requests from this IP, please try again later.",
  "retryAfter": 300
}
```

### Client-side Handling

```typescript
// API client with retry-after support
apiClient.interceptors.response.use(null, (error) => {
  if (error.response?.status === 429) {
    const retryAfter = error.response.headers['retry-after'];
    const seconds = parseInt(retryAfter) || 60;
    
    // Show user message
    showNotification(`Too many requests. Try again in ${seconds}s`);
    
    // Retry after delay
    setTimeout(() => {
      retryRequest();
    }, seconds * 1000);
  }
  return Promise.reject(error);
});
```

## Monitoring & Logging

### Track Rate Limit Hits

```typescript
const limiter = rateLimit({
  handler: (req, res, options) => {
    // Log rate limit violation
    console.warn(`Rate limit exceeded: ${req.ip}`, {
      path: req.path,
      method: req.method,
      timestamp: new Date().toISOString()
    });

    res.status(429).json({
      message: options.message,
      retryAfter: Math.ceil(options.windowMs / 1000)
    });
  }
});
```

### Alerting

```typescript
const limiter = rateLimit({
  handler: (req, res, options) => {
    const violations = req.rateLimit.current;
    
    // Alert if suspicious
    if (violations > 50) {
      sendSecurityAlert({
        type: 'RATE_LIMIT_ABUSE',
        ip: req.ip,
        violations,
        path: req.path
      });
    }

    res.status(429).send('Too many requests');
  }
});
```

## Test Cases

```typescript
describe('Rate Limiting', () => {
  test('allows requests within limit', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'pass' });
      
      expect(res.status).toBeLessThan(429);
    }
  });

  test('rejects requests over limit', async () => {
    for (let i = 0; i < 6; i++) {
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'pass' });
    }

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'test@example.com', password: 'pass' });

    expect(res.status).toBe(429);
    expect(res.body.message).toContain('Too many requests');
  });

  test('resets after window expires', async (done) => {
    const limiter = rateLimit({
      windowMs: 100,  // 100ms for testing
      max: 1
    });

    const app = express();
    app.use(limiter);
    app.get('/test', (req, res) => res.send('ok'));

    // First request succeeds
    request(app).get('/test').expect(200);

    // Second request fails
    request(app).get('/test').expect(429);

    // Wait for window to expire
    setTimeout(() => {
      // Third request succeeds (window reset)
      request(app).get('/test').expect(200, done);
    }, 150);
  });

  test('rate limit headers present', async () => {
    const res = await request(app)
      .get('/api/data');

    expect(res.headers['ratelimit-limit']).toBeDefined();
    expect(res.headers['ratelimit-remaining']).toBeDefined();
    expect(res.headers['ratelimit-reset']).toBeDefined();
  });
});
```

## Advanced Patterns

### Adaptive Rate Limiting

```typescript
// Stricter limits for suspicious behavior
const adaptiveLimiter = (req, res, next) => {
  let limit = 100;

  // Increase limit for known good actors
  if (req.user && req.user.subscriptionTier === 'premium') {
    limit = 1000;
  }

  // Decrease limit for suspicious activity
  if (req.headers['user-agent']?.includes('bot')) {
    limit = 10;
  }

  // Decrease further if many failures
  if (req.failureCount > 5) {
    limit = 5;
  }

  const limiter = rateLimit({ max: limit });
  return limiter(req, res, next);
};
```

### Challenge-Response

```typescript
// Instead of blocking, require solving a CAPTCHA
const limiter = rateLimit({
  handler: (req, res) => {
    res.status(429).json({
      message: 'Please complete CAPTCHA',
      captchaRequired: true,
      captchaId: generateCaptchaId()
    });
  }
});
```

## Checklist

- ✅ Global rate limiting enabled
- ✅ Stricter limits on sensitive endpoints
- ✅ Redis store for distributed systems
- ✅ Proper 429 responses with Retry-After
- ✅ Logging of rate limit violations
- ✅ Alerts for suspicious patterns
- ✅ Health checks excluded
- ✅ Authenticated users trusted more
- ✅ User-agent filtering for bots
- ✅ Monitoring in place

## References

- [OWASP Rate Limiting](https://owasp.org/www-community/attacks/Brute_force_attack)
- [express-rate-limit](https://github.com/nfriedly/express-rate-limit)
- [CWE-770: Allocation of Resources Without Limits](https://cwe.mitre.org/data/definitions/770.html)
- [RFC 6585 - HTTP Status Code 429](https://tools.ietf.org/html/rfc6585)
