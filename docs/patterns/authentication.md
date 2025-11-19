# Authentication Pattern

## Overview

This document explains the authentication patterns implemented in the application for secure user identification and verification.

## Pattern Implementation

### 1. Password Hashing with bcrypt

**Why**: Bcrypt provides adaptive hashing with salt, making it resistant to brute force and rainbow table attacks.

**Backend Implementation** (`services/auth.ts`):
```typescript
import bcrypt from 'bcryptjs';

// Hash password with 10 rounds of salt
const hashedPassword = await hashPassword(password, 10);

// Compare incoming password with hash
const isValid = await comparePassword(inputPassword, hashedPassword);
```

**Key Points**:
- Never store plain passwords
- Use 10+ bcrypt rounds (adjustable for performance)
- Comparison should be timing-safe to prevent timing attacks

### 2. Password Strength Requirements

**Policy**:
- Minimum 12 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one digit (0-9)
- At least one special character (!@#$%^&*)

**Frontend Validation** (`frontend/components/RegisterComponent.tsx`):
```typescript
const { score, feedback } = getPasswordStrength(password);
// score: 0-100
// feedback: Array of suggestions
```

**Backend Validation** (`backend/controllers/auth.ts`):
```typescript
body('password')
  .isLength({ min: 12 })
  .custom((password) => {
    if (!isStrongPassword(password)) {
      throw new Error('Password does not meet requirements');
    }
  })
```

### 3. JWT Token Generation

**Token Payload**:
```typescript
{
  userId: string,
  email: string,
  iat: number,      // Issued at
  exp: number       // Expiration
}
```

**Generation** (`services/auth.ts`):
```typescript
const token = generateToken({
  userId: user.id,
  email: user.email
});

// Encoded with JWT_SECRET (min 32 chars)
// Algorithm: HS256
// Expires: 7 days (configurable)
```

**Verification**:
```typescript
const payload = verifyToken(token);
// Throws error if invalid, expired, or tampered
```

### 4. Secure Cookie Configuration

**Set During Login**:
```typescript
res.cookie('authToken', token, {
  httpOnly: true,           // Not accessible via JavaScript
  secure: true,             // HTTPS only
  sameSite: 'strict',       // CSRF protection
  maxAge: 7 * 24 * 60 * 60 * 1000  // 7 days
});
```

**Attributes Explained**:
- `httpOnly`: Prevents XSS attacks from stealing tokens
- `secure`: Ensures cookie only sent over HTTPS
- `sameSite`: Prevents CSRF attacks
  - `strict`: Cookie only sent to same site
  - `lax`: Cookie sent with top-level navigation
  - `none`: Requires `secure` flag

### 5. Token Refresh Pattern

**Issue**: Long-lived tokens increase attack surface.

**Solution**: Implement token refresh
```typescript
// Old token still valid for refresh requests
const newToken = refreshToken(expiredToken);
```

**Flow**:
1. Issue short-lived access token (15 min)
2. Issue long-lived refresh token (7 days)
3. Use refresh token to get new access token
4. Store only refresh token securely

## Security Considerations

### ✅ What We Do

- Hash passwords with bcrypt (adaptive hashing)
- Enforce strong password requirements
- Use short-lived tokens (configurable)
- Secure token storage (HttpOnly cookies)
- Timing-safe comparison (prevent timing attacks)
- Log failed authentication attempts
- Rate limit login attempts

### ❌ What We Avoid

- Storing plain passwords
- Using weak algorithms (MD5, SHA1)
- Long-lived tokens without refresh
- Storing tokens in localStorage
- Logging sensitive information
- Predictable token generation

## Frontend Usage

```typescript
// Hook for authentication
const { register, login, logout, error, loading } = useAuth();

// Register new user
try {
  await register(email, password, name);
  // Redirected to dashboard
} catch (err) {
  console.error(err.message);
}

// Login
try {
  await login(email, password);
  // Token stored in sessionStorage
  // Cookie set with HttpOnly flag
} catch (err) {
  console.error('Login failed');
}

// Logout
await logout();
// Tokens cleared
// Cookie removed
```

## Backend Usage

```typescript
// Routes with protection
app.post('/api/protected', requireAuth, (req, res) => {
  const token = res.locals.token;
  const payload = verifyToken(token);
  // Process authenticated request
});
```

## Attack Prevention

### Brute Force Protection
- Rate limit: 5 failed attempts per 15 minutes
- Progressive delays
- Account temporary lockout

### Dictionary Attacks
- Strong password requirements
- Bcrypt with high salt rounds
- Password history (don't reuse)

### Session Hijacking
- HttpOnly cookies
- Secure flag (HTTPS only)
- Short-lived tokens
- User verification on sensitive operations

### Timing Attacks
- Timing-safe comparison function
- Consistent response times
- Avoid leaking password length info

## Testing

```typescript
// Test password hashing
const hash1 = await hashPassword('password123!');
const hash2 = await hashPassword('password123!');
expect(hash1).not.toBe(hash2); // Different salts
expect(await comparePassword('password123!', hash1)).toBe(true);

// Test token generation
const token = generateToken({ userId: '123', email: 'test@example.com' });
const payload = verifyToken(token);
expect(payload.userId).toBe('123');

// Test expired token
const expiredToken = generateToken({...}, { expiresIn: '-1s' });
expect(() => verifyToken(expiredToken)).toThrow();
```

## Configuration

### Environment Variables

```bash
JWT_SECRET=your_secret_key_min_32_chars_long
JWT_EXPIRE=7d
BCRYPT_ROUNDS=10
```

### Customization

**Change token expiration**:
```bash
JWT_EXPIRE=24h
```

**Change password rounds**:
```bash
BCRYPT_ROUNDS=12  # Higher = slower but more secure
```

## References

- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [bcrypt Documentation](https://github.com/dcodeIO/bcrypt.js)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
- [CWE-640: Weak Password Recovery Mechanism](https://cwe.mitre.org/data/definitions/640.html)
