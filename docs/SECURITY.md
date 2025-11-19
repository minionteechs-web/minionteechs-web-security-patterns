# Security Implementation Guide

Complete guide to the security patterns implemented in this project.

## Overview

This project implements comprehensive security patterns across the full stack to protect against OWASP Top 10 vulnerabilities and other common attacks.

## Security Matrix

| Vulnerability | Pattern | Backend | Frontend | Status |
|---|---|---|---|---|
| Injection (SQL/NoSQL) | Input Validation + Sanitization | ✅ | ✅ | Protected |
| Broken Authentication | JWT + Bcrypt | ✅ | ✅ | Protected |
| Sensitive Data Exposure | HTTPS + Encryption | ✅ | ✅ | Protected |
| XML External Entities | Not Applicable | N/A | N/A | N/A |
| Broken Access Control | RBAC + Authorization | ✅ | ✅ | Protected |
| Security Misconfiguration | Helmet.js + CSP | ✅ | ✅ | Protected |
| XSS | HTML Encoding + CSP | ✅ | ✅ | Protected |
| Insecure Deserialization | Type Validation | ✅ | ✅ | Protected |
| Using Components with Known Vulns | npm audit | ✅ | ✅ | Monitored |
| Insufficient Logging | Security Logging | ✅ | ✅ | Implemented |

## Backend Security Layers

### Layer 1: Network Security
- HTTPS/TLS encryption
- CORS configuration
- Request size limits (10MB)

### Layer 2: Request Processing
- Security headers (Helmet.js)
- CSRF token validation
- Rate limiting
- Parameter pollution prevention
- Data sanitization

### Layer 3: Business Logic
- Input validation
- Authentication verification
- Authorization checks
- Password strength validation
- Secure password hashing

### Layer 4: Data Protection
- Sensitive data redaction
- Secure logging
- Database connection security

## Frontend Security Layers

### Layer 1: Input Handling
- Format validation
- Real-time feedback
- Pattern matching
- Length constraints

### Layer 2: Data Transmission
- HTTPS enforcement
- CSRF token headers
- Secure cookie handling
- Credentials in requests

### Layer 3: Output Rendering
- HTML entity encoding
- DOMPurify sanitization
- Safe URL validation
- CSP compliance

### Layer 4: Storage Security
- SessionStorage for tokens (not localStorage)
- HttpOnly cookies for sensitive tokens
- No plaintext secrets

## Detailed Pattern Implementation

### 1. Authentication & Password Security

**Password Requirements**:
- Minimum 12 characters
- At least 1 uppercase letter (A-Z)
- At least 1 lowercase letter (a-z)
- At least 1 digit (0-9)
- At least 1 special character (!@#$%^&*)

**Hashing**:
- Algorithm: bcrypt
- Salt rounds: 10 (default)
- Time factor: ~100ms per hash

**Token Management**:
- Type: JWT (JSON Web Token)
- Algorithm: HS256
- Expiration: 7 days (configurable)
- Storage: HttpOnly cookie + sessionStorage

**Example Flow**:
```
1. User submits password
2. Frontend validates strength (client-side)
3. Frontend sends with HTTPS
4. Backend validates again (server-side)
5. Backend hashes with bcrypt + 10 rounds
6. Backend stores hash (never plaintext)
7. Backend generates JWT token
8. Backend sets HttpOnly secure cookie
9. Frontend stores token in sessionStorage
```

### 2. CSRF Protection

**Token-Based Protection**:
- Generate cryptographically random token
- Send to client via cookie
- Client sends back in header or body
- Server validates timing-safe comparison

**SameSite Cookies**:
- Attribute: `SameSite=Strict`
- Effect: Prevent automatic cookie sending on cross-site requests
- Browser Support: 95%+

**Protected Operations**:
- POST: Create resource
- PUT: Update resource
- DELETE: Delete resource
- PATCH: Partial update

**Safe Operations** (no CSRF needed):
- GET: Safe and idempotent
- HEAD: Safe and idempotent
- OPTIONS: Safe and idempotent

**Validation Flow**:
```
1. GET /form → Server sends CSRF token in cookie
2. User fills form
3. POST /submit → Browser includes CSRF cookie
4. Client includes token in X-CSRF-Token header
5. Server validates:
   - Token exists
   - Token matches cookie
   - Tokens match (timing-safe compare)
6. If valid → Process request
   If invalid → Reject with 403
```

### 3. Input Validation & Sanitization

**Validation Approach**:
- **Whitelist** allowed characters
- **Never blacklist** (too easy to bypass)
- **Validate on both sides** (frontend + backend)
- **Never trust user input**

**Backend Validation Rules**:
```
Email:
  - Valid format: user@domain.com
  - Max length: 254 characters
  - Normalized: lowercase, trimmed

Password:
  - Min 12 characters
  - Mixed case + digits + special chars
  - Not in blacklist of common passwords

Name:
  - Min 2, Max 100 characters
  - Allowed: letters, spaces, hyphens, apostrophes
  - Pattern: /^[a-zA-Z\s'-]+$/
```

**Sanitization Operations**:
```
HTML Entities:
  & → &amp;
  < → &lt;
  > → &gt;
  " → &quot;
  ' → &#039;
  / → &#x2F;

MongoDB:
  Remove $ and . from keys
  Prevents query operators injection

URL:
  Validate protocol (http/https only)
  Reject javascript: and data: URLs
```

### 4. XSS Prevention

**Defense Mechanisms**:

1. **Output Encoding**
   - Context-aware escaping
   - HTML entity encoding
   - URL encoding
   - JavaScript encoding

2. **Content Security Policy**
   ```
   default-src 'self'
   script-src 'self'
   style-src 'self' 'unsafe-inline'
   img-src 'self' data: https:
   connect-src 'self'
   object-src 'none'
   frame-src 'none'
   ```

3. **Input Validation**
   - Reject dangerous patterns
   - Whitelist allowed content

4. **Sanitization**
   - DOMPurify for user-generated HTML
   - Strip all but allowed tags/attributes

**Attack Scenarios Blocked**:
```
❌ <img src=x onerror="alert(1)">
   → Blocked by CSP (no inline scripts)
   → Blocked by output encoding

❌ <script>alert('xss')</script>
   → Blocked by CSP
   → Blocked by output encoding

❌ <iframe src="javascript:alert(1)">
   → Blocked by CSP frame-src 'none'

❌ document.innerHTML = userInput
   → Use DOMPurify.sanitize() first
```

### 5. Rate Limiting & DoS Prevention

**Strategy**:
- Global limit: 100 requests / 15 minutes per IP
- Login limit: 5 attempts / 15 minutes per IP
- Password change: 3 attempts / 1 hour per IP

**Implementation**:
- In-memory store (single server)
- Redis store (distributed)
- IP-based key generation
- Configurable skip conditions

**Response**:
```
HTTP/1.1 429 Too Many Requests
RateLimit-Limit: 100
RateLimit-Remaining: 0
RateLimit-Reset: 1640000000
Retry-After: 300

{
  "message": "Too many requests. Please try again later."
}
```

**Bypass Prevention**:
- IP-based (not easy to spoof)
- User ID for authenticated requests
- Distributed rate limiting for multiple servers

### 6. Security Headers

**Headers Set**:

| Header | Value | Purpose |
|--------|-------|---------|
| `Content-Security-Policy` | See above | XSS prevention |
| `Strict-Transport-Security` | max-age=31536000 | HTTPS enforcement |
| `X-Content-Type-Options` | nosniff | MIME sniffing prevention |
| `X-Frame-Options` | DENY | Clickjacking prevention |
| `X-XSS-Protection` | 1; mode=block | XSS filter (legacy) |
| `Referrer-Policy` | strict-origin-when-cross-origin | Referrer control |

**HSTS (HTTP Strict Transport Security)**:
- Enforces HTTPS for 1 year
- Prevents downgrade attacks
- Preload enabled for early adoption

### 7. Secure Cookie Configuration

**Flags**:
- `HttpOnly`: Not accessible via JavaScript (prevents token theft)
- `Secure`: Only sent over HTTPS (prevents man-in-the-middle)
- `SameSite=Strict`: Not sent on cross-site requests (CSRF prevention)
- `Max-Age`: 7 days for auth tokens

**Implementation**:
```typescript
res.cookie('authToken', token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000
});
```

## Threat Model & Mitigations

### Attack: Brute Force Login

**Threat**: Attacker tries many passwords

**Mitigation**:
- Rate limit: 5 attempts per 15 minutes
- Progressive delays
- Account lockout after X attempts
- Log failed attempts

**Response**:
```
HTTP 429 Too Many Requests
Retry-After: 900
```

### Attack: SQL/NoSQL Injection

**Threat**: Attacker injects code in query

**Mitigation**:
- Input validation (whitelist)
- Parameterized queries
- mongo-sanitize library
- Type checking

**Example Protected**:
```
✅ Safe:
  db.users.findOne({ email: sanitized_email })

❌ Vulnerable:
  db.users.find({ email: { $ne: null } })
  // Returns all users!
```

### Attack: XSS (Cross-Site Scripting)

**Threat**: Attacker injects JavaScript

**Mitigation**:
- Output encoding (HTML entities)
- Content Security Policy
- Input validation
- DOMPurify sanitization

**Example Protected**:
```
✅ Safe:
  <div>{escapeHtml(userInput)}</div>

❌ Vulnerable:
  <div dangerouslySetInnerHTML={{ __html: userInput }} />
```

### Attack: CSRF (Cross-Site Request Forgery)

**Threat**: Attacker tricks user into performing action

**Mitigation**:
- CSRF tokens
- SameSite cookies
- Origin validation
- Referer checking

**Example Protected**:
```
✅ Safe:
  // Token validated by middleware
  app.use(csrfProtection);

❌ Vulnerable:
  // No CSRF protection
  app.post('/delete', (req, res) => { /* ... */ });
```

### Attack: Session Hijacking

**Threat**: Attacker steals session token

**Mitigation**:
- HttpOnly cookies (JavaScript can't steal)
- Secure flag (HTTPS only)
- Short expiration (7 days)
- Token refresh mechanism
- SSL/TLS encryption

### Attack: Man-in-the-Middle (MITM)

**Threat**: Attacker intercepts traffic

**Mitigation**:
- HTTPS/TLS encryption
- HSTS headers
- Certificate pinning (optional)
- Secure cookie flag

### Attack: Data Exposure

**Threat**: Sensitive data leaked

**Mitigation**:
- Encrypt sensitive data
- Secure logging (redact tokens)
- Principle of least privilege
- Data classification
- Access controls

## Security Testing Checklist

### Manual Testing
- [ ] Test invalid email formats
- [ ] Test weak passwords
- [ ] Test SQL/NoSQL injection payloads
- [ ] Test XSS payloads in all input fields
- [ ] Test CSRF by submitting form from another site
- [ ] Test rate limiting by exceeding limits
- [ ] Test with HTTPS disabled (should fail)
- [ ] Test with invalid tokens
- [ ] Test with expired tokens
- [ ] Test accessing protected routes without auth

### Automated Testing
- [ ] Run `npm audit` for vulnerable dependencies
- [ ] Run security linters
- [ ] Run SAST (Static Application Security Testing)
- [ ] Run DAST (Dynamic Application Security Testing)
- [ ] Run dependency scanning

### Tools

**Backend**:
```bash
npm audit                    # Dependency vulnerabilities
npm run lint                 # Code quality
```

**Frontend**:
```bash
npm audit                    # Dependency vulnerabilities
npm run build                # Type checking
```

**Online**:
- OWASP ZAP (penetration testing)
- Burp Suite (security testing)
- Snyk (vulnerability scanning)

## Incident Response

### If Breach Detected

1. **Immediate Actions**
   - Invalidate all tokens
   - Force password reset
   - Investigate scope
   - Preserve evidence

2. **Notification**
   - Inform affected users
   - Provide guidance
   - Offer support

3. **Post-Incident**
   - Root cause analysis
   - Update security measures
   - Implement improvements
   - Document lessons learned

## Continuous Security

### Regular Tasks

**Weekly**:
- Review security logs
- Check for suspicious activity

**Monthly**:
- Run `npm audit` and patch
- Review access logs
- Security team meeting

**Quarterly**:
- Penetration testing
- Security training
- Dependency audit
- Policy review

**Annually**:
- Full security audit
- Compliance check
- Disaster recovery drill

## Compliance & Standards

This project implements security standards from:

- **OWASP Top 10**: Addresses top security risks
- **CWE/SANS**: Common weakness enumeration
- **NIST Guidelines**: National standards
- **PCI DSS**: Payment Card Industry standards (if applicable)

## References

### Security Frameworks
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP Testing Guide](https://owasp.org/www-project-web-security-testing-guide/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)

### Standards & Guidelines
- [CWE: Common Weakness Enumeration](https://cwe.mitre.org/)
- [RFC 2818: HTTP over TLS](https://tools.ietf.org/html/rfc2818)
- [RFC 6265: HTTP State Management](https://tools.ietf.org/html/rfc6265)

### Implementation Guides
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [React Security Guidelines](https://snyk.io/blog/10-react-security-best-practices/)
- [MDN Web Security](https://developer.mozilla.org/en-US/docs/Web/Security)

### Libraries Documentation
- [Helmet.js](https://helmetjs.github.io/)
- [express-validator](https://express-validator.github.io/)
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken)
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js)
- [DOMPurify](https://github.com/cure53/DOMPurify)

## Support

- **Security Issues**: Email security@minionteechs.com
- **Documentation**: See `/docs/patterns/` directory
- **Questions**: Open GitHub issue

---

**Last Updated**: 2025-11-19  
**Version**: 1.0.0  
**Status**: Production Ready 🚀
