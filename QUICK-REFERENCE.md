# Quick Reference Card

## 🔒 Security Patterns Cheat Sheet

### 1. Authentication

**Password Requirements**:
- Minimum 12 characters
- At least 1 uppercase (A-Z)
- At least 1 lowercase (a-z)
- At least 1 digit (0-9)
- At least 1 special char (!@#$%^&*)

**Token**:
- Type: JWT (HS256)
- Expiration: 7 days
- Storage: HttpOnly cookie + sessionStorage

**Hashing**:
```typescript
const hash = await hashPassword(password, 10);  // 10 rounds
const match = await comparePassword(password, hash);
```

---

### 2. CSRF Protection

**Three-Layer Defense**:
1. CSRF Token validation
2. SameSite cookie attribute
3. Origin header checking

**Token Flow**:
```
GET /api/form → Receive token in cookie
POST /api/submit → Send token in X-CSRF-Token header
```

**Backend Validation**:
```typescript
app.use(csrfProtection);  // Validates all POST/PUT/DELETE/PATCH
```

---

### 3. Input Validation

**Backend (express-validator)**:
```typescript
body('email').isEmail().normalizeEmail()
body('password').custom(isStrongPassword)
body('name').matches(/^[a-zA-Z\s'-]+$/)
```

**Frontend**:
```typescript
if (!isValidEmail(email)) setError('Invalid');
if (!isStrongPassword(password)) setError('Weak');
```

---

### 4. XSS Prevention

**Output Encoding**:
```typescript
// ❌ Dangerous
<div>{userInput}</div>

// ✅ Safe
<div>{escapeHtml(userInput)}</div>

// ✅ With HTML allowed
const clean = DOMPurify.sanitize(html);
<div dangerouslySetInnerHTML={{ __html: clean }} />
```

**CSP Header**:
```
default-src 'self'
script-src 'self'
object-src 'none'
```

---

### 5. Rate Limiting

**Global**:
- 100 requests / 15 minutes per IP

**Sensitive Endpoints**:
- Login: 5 attempts / 15 minutes
- Password Change: 3 attempts / 1 hour

**Implementation**:
```typescript
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many attempts'
});

app.post('/login', limiter, loginHandler);
```

---

### 6. Security Headers

**Helmet.js**:
```typescript
app.use(helmet({
  contentSecurityPolicy: { /* CSP config */ },
  strictTransportSecurity: { maxAge: 31536000 },
  frameguard: { action: 'deny' },
  noSniff: true,
  xssFilter: true
}));
```

---

### 7. Secure Cookies

**Configuration**:
```typescript
res.cookie('authToken', token, {
  httpOnly: true,        // Not accessible via JS
  secure: true,          // HTTPS only
  sameSite: 'strict',    // CSRF protection
  maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days
});
```

---

### 8. NoSQL Injection Prevention

**Vulnerable**:
```
email: { $ne: null }  // Returns all users!
```

**Protected**:
```typescript
app.use(sanitizeData);  // mongo-sanitize
```

---

### 9. Error Handling

**Safe**:
```typescript
// Don't expose details
res.status(500).json({
  error: 'Server error. Please try again later.'
});
```

**Avoid**:
```typescript
// ❌ Leaks implementation
res.status(500).json({
  error: 'Database connection failed at 192.168.1.1:27017'
});
```

---

### 10. Logging

**Safe**:
```typescript
console.log(`Login attempt: ${email}`);
// Password not logged!
```

**Redact Sensitive Data**:
```typescript
const safe = redactSensitiveData(obj, 
  ['password', 'token', 'secret']);
```

---

## 🧪 Testing Checklist

- [ ] Valid input accepted
- [ ] Invalid input rejected
- [ ] SQL injection blocked
- [ ] XSS payloads blocked
- [ ] CSRF without token rejected
- [ ] Rate limit enforced
- [ ] Weak passwords rejected
- [ ] Strong passwords accepted
- [ ] HTTPS enforced (production)
- [ ] Security headers present
- [ ] Sensitive data not logged
- [ ] Errors don't leak info

---

## 📋 Deployment Checklist

- [ ] HTTPS configured
- [ ] JWT_SECRET changed (32+ chars)
- [ ] CORS_ORIGIN configured
- [ ] Database setup with auth
- [ ] Environment variables set
- [ ] Dependencies audited
- [ ] Security headers tested
- [ ] Rate limiting working
- [ ] Logging configured
- [ ] Error handling tested
- [ ] Backup procedure ready
- [ ] Monitoring enabled

---

## 🚨 When Things Go Wrong

**401 Unauthorized**:
- Token expired: Refresh token
- Invalid token: Re-login
- Missing token: Add Authorization header

**403 Forbidden**:
- CSRF token invalid: Get new token
- Rate limit exceeded: Wait and retry
- Insufficient permissions: Check authorization

**429 Too Many Requests**:
- Slow down requests
- Check Retry-After header
- Implement exponential backoff

---

## 📚 Quick Links

| Topic | File |
|-------|------|
| Setup | docs/GETTING-STARTED.md |
| Security | docs/SECURITY.md |
| Auth Pattern | docs/patterns/authentication.md |
| CSRF | docs/patterns/csrf-protection.md |
| Input Validation | docs/patterns/input-validation.md |
| XSS | docs/patterns/xss-prevention.md |
| Rate Limiting | docs/patterns/rate-limiting.md |
| API Example | examples/secure-auth-api.ts |
| Form Example | examples/secure-form-handling.tsx |

---

## 🎯 Remember

✅ **Always validate on backend** (frontend validation is for UX)  
✅ **Always escape output** (prevent XSS)  
✅ **Always hash passwords** (never plaintext)  
✅ **Always use HTTPS** (especially production)  
✅ **Always rate limit** (prevent abuse)  
✅ **Always log important events** (but not secrets)  
✅ **Always keep dependencies updated** (security patches)  

❌ **Never trust user input**  
❌ **Never expose error details**  
❌ **Never log passwords/tokens**  
❌ **Never commit .env files**  
❌ **Never use weak algorithms**  
❌ **Never disable HTTPS**  
❌ **Never ignore security warnings**  

---

**Last Updated**: November 2025  
**Version**: 1.0.0
