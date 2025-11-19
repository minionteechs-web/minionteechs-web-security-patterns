# Web Security Patterns - Full Stack

A comprehensive full-stack web application demonstrating modern security patterns and best practices for both backend (Node.js/Express) and frontend (React) development.

## 📚 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Security Patterns](#security-patterns)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Backend Patterns](#backend-patterns)
- [Frontend Patterns](#frontend-patterns)
- [Running the Application](#running-the-application)
- [Testing](#testing)
- [Contributing](#contributing)

## Overview

This project implements industry-standard security patterns to protect web applications from common vulnerabilities including:

- **OWASP Top 10** vulnerabilities
- **SQL/NoSQL Injection** attacks
- **Cross-Site Scripting (XSS)**
- **Cross-Site Request Forgery (CSRF)**
- **Brute force attacks**
- **Data exposure**

## Architecture

```
┌─────────────────────────────────────┐
│      Frontend (React)                │
│  - Input validation & sanitization   │
│  - XSS prevention                    │
│  - Secure token storage              │
│  - CSRF protection                   │
└────────────┬────────────────────────┘
             │ HTTPS + CORS
             ▼
┌─────────────────────────────────────┐
│    Backend (Express.js)              │
│  - Authentication & Authorization    │
│  - Rate limiting                     │
│  - Input validation                  │
│  - Output encoding                   │
│  - Security headers                  │
│  - CSRF token validation             │
└─────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│      Database (MongoDB)              │
│  - NoSQL injection prevention        │
│  - Secure connection                 │
└─────────────────────────────────────┘
```

## Security Patterns

### 1. **Authentication**
- JWT-based authentication
- Secure password hashing with bcrypt
- Password strength validation
- Token expiration and refresh

### 2. **Authorization**
- Role-based access control (RBAC)
- Route-level middleware protection
- User context validation

### 3. **CSRF Protection**
- CSRF token generation and validation
- HTTP-only, Secure, SameSite cookies
- Token rotation on state-changing requests

### 4. **Input Validation & Sanitization**
- Express-validator for server-side validation
- HTML entity encoding
- NoSQL injection prevention
- HTTP Parameter Pollution prevention

### 5. **XSS Prevention**
- Content Security Policy (CSP) headers
- HTML encoding of user input
- DOMPurify for client-side sanitization
- Secure template rendering

### 6. **Rate Limiting**
- IP-based rate limiting
- Per-endpoint limits
- DoS attack prevention
- Brute force protection

### 7. **Security Headers**
- Helmet.js middleware configuration
- HSTS (HTTP Strict Transport Security)
- X-Frame-Options (Clickjacking prevention)
- X-Content-Type-Options (MIME sniffing prevention)

### 8. **Secure Data Handling**
- Sensitive data redaction in logs
- HttpOnly cookies for auth tokens
- SessionStorage for frontend tokens
- Encrypted HTTPS connections

## Project Structure

```
minionteechs-web-security-patterns/
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   │   └── security.ts          # Security middleware
│   │   ├── controllers/
│   │   │   └── auth.ts             # Authentication controllers
│   │   ├── services/
│   │   │   └── auth.ts             # Auth service logic
│   │   ├── utils/
│   │   │   └── security.ts         # Security utilities
│   │   └── index.ts                 # Express app setup
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── LoginComponent.tsx
│   │   │   └── RegisterComponent.tsx
│   │   ├── hooks/
│   │   │   └── useAuth.ts          # Auth state management
│   │   ├── utils/
│   │   │   ├── security.ts         # Frontend security utils
│   │   │   └── api.ts              # API client with security headers
│   │   └── App.tsx
│   ├── package.json
│   └── tsconfig.json
├── docs/
│   ├── patterns/
│   │   ├── authentication.md
│   │   ├── csrf-protection.md
│   │   ├── input-validation.md
│   │   ├── xss-prevention.md
│   │   └── rate-limiting.md
│   └── README.md
├── examples/
│   ├── secure-api-usage.ts
│   └── secure-form-handling.tsx
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 16+
- npm or yarn
- MongoDB (for database)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/minionteechs/web-security-patterns.git
   cd web-security-patterns
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

## Backend Patterns

### 1. Security Middleware Stack

```typescript
// middleware/security.ts
app.use(securityHeaders);              // Helmet.js headers
app.use(createRateLimiter());          // Rate limiting
app.use(sanitizeData);                 // NoSQL injection prevention
app.use(preventParameterPollution);    // HPP protection
app.use(csrfProtection);               // CSRF validation
```

### 2. Password Security

```typescript
// services/auth.ts
import { hashPassword, comparePassword, isStrongPassword } from '../services/auth';

// Hash password
const hashed = await hashPassword(password, 10); // 10 bcrypt rounds

// Verify password
const match = await comparePassword(inputPassword, hashedPassword);

// Check strength
if (!isStrongPassword(password)) {
  // Requirements: 12+ chars, uppercase, lowercase, numbers, special chars
}
```

### 3. JWT Token Handling

```typescript
// services/auth.ts
const token = generateToken({ userId: user.id, email: user.email });
const payload = verifyToken(token);
```

### 4. Input Validation

```typescript
// controllers/auth.ts
export const register = [
  body('email')
    .trim()
    .toLowerCase()
    .isEmail()
    .normalizeEmail(),
  body('password')
    .isLength({ min: 12 })
    .custom((pwd) => isStrongPassword(pwd)),
  body('name')
    .trim()
    .matches(/^[a-zA-Z\s'-]+$/),
  // ... handler
];
```

## Frontend Patterns

### 1. Secure Storage

```typescript
// utils/security.ts
import { secureStorage } from '../utils/security';

// Use sessionStorage for tokens (cleared on browser close)
secureStorage.setToken(token);
const token = secureStorage.getToken();
secureStorage.removeToken();
```

### 2. API Client with CSRF Protection

```typescript
// utils/api.ts
const client = axios.create({ withCredentials: true });

// Automatically adds CSRF token and Authorization header
client.interceptors.request.use((config) => {
  const csrfToken = getCsrfToken();
  if (csrfToken) {
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  // Add authorization header
  return config;
});
```

### 3. Input Validation & Sanitization

```typescript
// components/RegisterComponent.tsx
import { escapeHtml, isValidEmail, isStrongPassword } from '../utils/security';

// Validate email
if (!isValidEmail(email)) {
  alert('Invalid email');
}

// Validate password strength
if (!isStrongPassword(password)) {
  alert('Password too weak');
}

// Escape output to prevent XSS
<div>{escapeHtml(userInput)}</div>
```

### 4. XSS Prevention

```typescript
// Escape HTML
const escaped = escapeHtml(userInput);

// Use Content Security Policy headers (set by backend)
// Prevent inline scripts: script-src 'self'
```

### 5. Authentication Hook

```typescript
// hooks/useAuth.ts
const { register, login, logout, error, loading } = useAuth();

// Register
await register(email, password, name);

// Login
await login(email, password);

// Logout
await logout();
```

## Running the Application

### Start Backend

```bash
cd backend
npm run dev        # Development with ts-node
npm run build      # Build TypeScript
npm start          # Run production build
```

Backend runs on `http://localhost:3001`

### Start Frontend

```bash
cd frontend
npm start          # Development server
npm run build      # Production build
```

Frontend runs on `http://localhost:3000`

## Testing

### Backend Tests

```bash
cd backend
npm test           # Run Jest tests
npm run test:watch # Watch mode
```

### Frontend Tests

```bash
cd frontend
npm test           # Run Jest tests
```

## Security Checklist

- ✅ **HTTPS Only**: All traffic encrypted
- ✅ **CSRF Protection**: Token-based validation
- ✅ **XSS Prevention**: HTML encoding and CSP headers
- ✅ **SQL/NoSQL Injection**: Input validation and sanitization
- ✅ **Authentication**: JWT with secure passwords
- ✅ **Authorization**: Role-based access control
- ✅ **Rate Limiting**: Brute force protection
- ✅ **Security Headers**: Helmet.js configured
- ✅ **Secure Cookies**: HttpOnly, Secure, SameSite flags
- ✅ **Logging**: Sensitive data redaction

## Common Vulnerabilities Prevented

| Vulnerability | Pattern | Implementation |
|---|---|---|
| SQL Injection | Input Validation | express-validator + sanitization |
| XSS | HTML Encoding | escapeHtml() + CSP headers |
| CSRF | Token Validation | csrf-protection middleware |
| Brute Force | Rate Limiting | express-rate-limit |
| Weak Auth | Strong Passwords | bcrypt + validation rules |
| Session Hijacking | Secure Cookies | HttpOnly, Secure, SameSite |
| Clickjacking | X-Frame-Options | helmet.js |
| MIME Sniffing | X-Content-Type-Options | helmet.js |

## Documentation

For detailed explanations of each pattern, see:

- [Authentication Pattern](./docs/patterns/authentication.md)
- [CSRF Protection](./docs/patterns/csrf-protection.md)
- [Input Validation](./docs/patterns/input-validation.md)
- [XSS Prevention](./docs/patterns/xss-prevention.md)
- [Rate Limiting](./docs/patterns/rate-limiting.md)

## Best Practices

1. **Never commit `.env` files** - Use `.env.example` as template
2. **Keep dependencies updated** - Regular security patches
3. **Use HTTPS in production** - All traffic must be encrypted
4. **Validate on both sides** - Frontend and backend validation
5. **Sanitize all output** - Prevent XSS vulnerabilities
6. **Use environment variables** - For sensitive configuration
7. **Log security events** - But don't log sensitive data
8. **Review dependencies** - Check for vulnerabilities regularly

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP Cheat Sheets](https://cheatsheetseries.owasp.org/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [React Security Guidelines](https://snyk.io/blog/10-react-security-best-practices/)
- [MDN Web Security](https://developer.mozilla.org/en-US/docs/Web/Security)

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Follow security best practices
4. Add tests for new features
5. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

For security issues, please email security@minionteechs.com

For other questions, open an GitHub issue.

---

**Last Updated**: 2025-11-19  
**Maintainer**: MinioNTechS  
**Version**: 1.0.0
