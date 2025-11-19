# CSRF Protection Pattern

## Overview

Cross-Site Request Forgery (CSRF) attacks trick users into performing unwanted actions on websites where they're authenticated. This document explains how we prevent them.

## How CSRF Attacks Work

1. User logs into their bank (bank.com)
2. User visits malicious website (evil.com) in another tab
3. Malicious site includes: `<img src="bank.com/transfer?to=attacker&amount=1000">`
4. Browser automatically sends authenticated cookies
5. Transfer happens without user's knowledge

## Defense Mechanisms

### 1. CSRF Token Pattern

**Token Generation** (`middleware/security.ts`):
```typescript
const csrfToken = generateCsrfToken();  // Cryptographically random

// Send to client
res.cookie('csrfToken', token, {
  httpOnly: false,  // Accessible to JavaScript
  secure: true,
  sameSite: 'strict'
});
```

**Token Structure**:
- Unique per session
- Cryptographically random (32 bytes)
- Different from authentication token
- Not stored in JavaScript-accessible storage

### 2. Token Validation

**Server-side validation** (`middleware/security.ts`):
```typescript
if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
  const token = req.headers['x-csrf-token'] || req.body._csrf;
  const storedToken = req.cookies.csrfToken;

  if (!token || !storedToken) {
    return res.status(403).json({ error: 'CSRF token missing' });
  }

  if (!validateCsrfToken(token, storedToken)) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }
}
```

**Frontend sending token** (`utils/api.ts`):
```typescript
// Automatically add CSRF token to requests
client.interceptors.request.use((config) => {
  if (['post', 'put', 'delete', 'patch'].includes(config.method)) {
    const csrfToken = getCsrfToken();
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  return config;
});
```

### 3. SameSite Cookies

**Most important**: `SameSite` attribute on cookies

```typescript
res.cookie('authToken', token, {
  sameSite: 'strict'  // ⭐ Primary CSRF defense
});
```

**SameSite Options**:

| Option | Behavior | CSRF Risk |
|--------|----------|-----------|
| `strict` | Cookie only sent to same site | ✅ Protected |
| `lax` | Cookie sent with top-level nav | ⚠️ Mostly safe |
| `none` | Cookie always sent | ❌ Vulnerable |

**Flow with strict**:
1. User on bank.com (logged in)
2. User visits evil.com
3. evil.com form submits to bank.com
4. Browser **does not send** authToken cookie ✅

### 4. Token Refresh

**Prevent token reuse**:
```typescript
// Generate new token on each state-changing operation
const newToken = generateCsrfToken();
res.cookie('csrfToken', newToken, { /* ... */ });
```

## Implementation Details

### Backend Setup

```typescript
// middleware/security.ts
app.use(csrfProtection);  // Applied to all routes

// GET requests: Receive token
app.get('/api/form', (req, res) => {
  const csrfToken = res.locals.csrfToken;
  res.json({ csrfToken });
});

// POST requests: Must send token
app.post('/api/action', (req, res) => {
  // Middleware validates automatically
  // Token is valid if we reach here
});
```

### Frontend Setup

```typescript
// Get CSRF token before form submission
async function handleFormSubmit(e: FormEvent) {
  e.preventDefault();
  
  // Get token from cookie
  const csrfToken = getCsrfToken();
  
  // Send with request
  await fetch('/api/action', {
    method: 'POST',
    headers: {
      'X-CSRF-Token': csrfToken,
      'Content-Type': 'application/json'
    },
    credentials: 'include',  // Send cookies
    body: JSON.stringify({ /* ... */ })
  });
}
```

### HTML Form Alternative

```html
<form method="POST" action="/api/action">
  <input type="hidden" name="_csrf" value="{{ csrfToken }}">
  <!-- Other fields -->
  <button type="submit">Submit</button>
</form>
```

## Attack Scenarios

### ❌ Vulnerable Site (No CSRF Protection)

```html
<!-- On attacker's site -->
<img src="https://vulnerable.com/delete-account">
<!-- Browser sends cookies automatically -->
<!-- Action succeeds because no token needed -->
```

### ✅ Protected Site (With CSRF Protection)

```html
<!-- On attacker's site -->
<form method="POST" action="https://protected.com/delete-account">
  <button type="submit">Click Me!</button>
</form>

<!-- When submitted:
  1. Browser checks SameSite cookie
  2. Cookie not sent because different origin
  3. Missing CSRF token
  4. Request rejected ✅
-->
```

## CSRF vs CORS

**CORS** (Cross-Origin Resource Sharing):
- Controls which origins can make requests
- Client-side security
- Does NOT prevent CSRF

**CSRF Token**:
- Verifies user intent
- Server-side security
- Prevents CSRF even if CORS allows

**Always use BOTH**!

```typescript
// CORS: Restrict origins
app.use(cors({
  origin: 'https://yourdomain.com',
  credentials: true
}));

// CSRF: Verify tokens
app.use(csrfProtection);
```

## Security Considerations

### ✅ What We Do

- Generate cryptographically random tokens
- Validate tokens on all state-changing requests
- Use timing-safe comparison
- Set SameSite cookie attribute
- Refresh tokens regularly
- Support both header and body token submission

### ❌ What We Avoid

- Storing token only in cookie
- Predictable token generation
- Validating GET requests only
- Trusting Origin header alone
- Exposing token in URL parameters
- Reusing tokens across sessions

## Testing CSRF Protection

### Manual Test

```bash
# 1. Get CSRF token
curl -b cookies.txt -c cookies.txt http://localhost:3001/api/csrf-token

# 2. Try request without token (should fail)
curl -b cookies.txt -X POST http://localhost:3001/api/protected

# 3. Try with token (should succeed)
curl -b cookies.txt -H "X-CSRF-Token: YOUR_TOKEN" -X POST http://localhost:3001/api/protected

# 4. Try with invalid token (should fail)
curl -b cookies.txt -H "X-CSRF-Token: invalid" -X POST http://localhost:3001/api/protected
```

### Automated Test

```typescript
describe('CSRF Protection', () => {
  test('blocks request without CSRF token', async () => {
    const res = await fetch('/api/protected', {
      method: 'POST',
      credentials: 'include'
    });
    expect(res.status).toBe(403);
  });

  test('allows request with valid CSRF token', async () => {
    const tokenRes = await fetch('/api/csrf-token');
    const { csrfToken } = await tokenRes.json();

    const res = await fetch('/api/protected', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      credentials: 'include'
    });
    expect(res.status).toBe(200);
  });
});
```

## Configuration

### Environment Variables

```bash
# No specific CSRF env vars needed
# Uses defaults from middleware/security.ts
```

### Customization

**Disable CSRF for specific routes**:
```typescript
// GET requests don't validate
app.get('/api/public', (req, res) => {
  // No token needed
});
```

**Custom token locations**:
```typescript
const token = 
  req.headers['x-csrf-token'] ||      // Header
  req.body._csrf ||                   // Body
  req.query._csrf;                    // Query (not recommended)
```

## References

- [OWASP CSRF Prevention](https://owasp.org/www-community/attacks/csrf)
- [SameSite Cookie Explained](https://web.dev/samesite-cookies-explained/)
- [CWE-352: Cross-Site Request Forgery](https://cwe.mitre.org/data/definitions/352.html)
- [Double Submit Cookie Pattern](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
