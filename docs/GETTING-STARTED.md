# Getting Started

## Quick Start

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your configuration
# Make sure JWT_SECRET is at least 32 characters

# Development
npm run dev

# Production build
npm run build
npm start
```

Backend runs on `http://localhost:3001`

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create .env.local
cp .env.example .env.local

# Update with your backend URL
REACT_APP_API_URL=http://localhost:3001/api

# Development
npm start

# Production build
npm run build
```

Frontend runs on `http://localhost:3000`

## Architecture Overview

```
Client (Browser)
    ↓ HTTPS
┌─────────────────────────────────┐
│ React Frontend                  │
│ - Input Validation              │
│ - XSS Prevention                │
│ - CSRF Token Handling           │
│ - Secure Token Storage          │
└─────────────────────────────────┘
    ↓ HTTPS + Headers
┌─────────────────────────────────┐
│ Express Backend                 │
│ - Authentication (JWT)          │
│ - Authorization                 │
│ - Input Sanitization            │
│ - Rate Limiting                 │
│ - Security Headers              │
│ - CSRF Validation               │
└─────────────────────────────────┘
    ↓
┌─────────────────────────────────┐
│ Database (MongoDB)              │
│ - Secure Connection             │
│ - NoSQL Injection Prevention     │
└─────────────────────────────────┘
```

## Key Security Patterns

### 1. Authentication ✅

- JWT tokens with 7-day expiration
- Bcrypt password hashing (10 rounds)
- Strong password requirements
- Secure HttpOnly cookies

**Example**:
```typescript
// Backend
const token = generateToken({ userId: user.id, email: user.email });

// Frontend
secureStorage.setToken(token);
```

### 2. CSRF Protection ✅

- Token-based validation
- SameSite cookie attribute
- Automatic header injection

**Example**:
```typescript
// Backend validates all state-changing requests
app.use(csrfProtection);

// Frontend automatically adds token
apiClient.interceptors.request.use((config) => {
  if (['post', 'put', 'delete'].includes(config.method)) {
    config.headers['X-CSRF-Token'] = getCsrfToken();
  }
  return config;
});
```

### 3. Input Validation ✅

- Express-validator on backend
- HTML entity encoding
- NoSQL injection prevention
- URL validation

**Example**:
```typescript
// Backend
body('email').isEmail().normalizeEmail(),
body('password').custom(isStrongPassword),
body('name').matches(/^[a-zA-Z\s'-]+$/),

// Frontend
if (!isValidEmail(email)) {
  setError('Invalid email');
}
```

### 4. XSS Prevention ✅

- Content Security Policy headers
- HTML encoding
- DOMPurify sanitization
- React automatic escaping

**Example**:
```typescript
// Always escape user input
<div>{escapeHtml(userInput)}</div>

// Use DOMPurify for user-generated HTML
const clean = DOMPurify.sanitize(html);
<div dangerouslySetInnerHTML={{ __html: clean }} />
```

### 5. Rate Limiting ✅

- Global 100 req/15 min limit
- Endpoint-specific stricter limits
- Login: 5 attempts/15 min
- Brute force protection

**Example**:
```typescript
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many login attempts'
});

app.post('/api/auth/login', loginLimiter, authController.login);
```

### 6. Security Headers ✅

- Helmet.js configuration
- Content Security Policy
- HSTS
- X-Frame-Options
- X-Content-Type-Options

**Example**:
```typescript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      objectSrc: ["'none'"]
    }
  },
  strictTransportSecurity: { maxAge: 31536000 },
  frameguard: { action: 'deny' }
}));
```

## Common Workflows

### User Registration

```
1. Frontend validates input
   ↓
2. Frontend submits form with CSRF token
   ↓
3. Backend validates and sanitizes
   ↓
4. Backend checks password strength
   ↓
5. Backend hashes password with bcrypt
   ↓
6. Backend creates user
   ↓
7. Backend generates JWT token
   ↓
8. Backend sets secure HttpOnly cookie
   ↓
9. Frontend stores token in sessionStorage
   ↓
10. Frontend redirects to dashboard
```

### User Login

```
1. Frontend shows login form
   ↓
2. User enters credentials
   ↓
3. Frontend validates email format
   ↓
4. Frontend submits with CSRF token
   ↓
5. Backend rate limits check (5/15min)
   ↓
6. Backend validates input
   ↓
7. Backend finds user by email
   ↓
8. Backend compares password with bcrypt
   ↓
9. Backend generates JWT token
   ↓
10. Backend sets secure cookie
    ↓
11. Frontend stores token and redirects
```

### Protected API Call

```
1. Frontend makes API request
   ↓
2. Axios interceptor adds:
   - Authorization: Bearer TOKEN
   - X-CSRF-Token: TOKEN
   ↓
3. Backend checks Authorization header
   ↓
4. Backend verifies JWT signature
   ↓
5. Backend checks token expiration
   ↓
6. Backend validates CSRF token
   ↓
7. Backend processes request
   ↓
8. Backend returns response
```

## File Structure

```
backend/
├── src/
│   ├── middleware/
│   │   └── security.ts           # All security middleware
│   ├── controllers/
│   │   └── auth.ts              # Authentication handlers
│   ├── services/
│   │   └── auth.ts              # Auth logic (JWT, bcrypt)
│   ├── utils/
│   │   └── security.ts          # Security utilities
│   └── index.ts                 # Express app entry point
├── package.json
├── tsconfig.json
└── .env.example

frontend/
├── src/
│   ├── components/
│   │   ├── LoginComponent.tsx
│   │   └── RegisterComponent.tsx
│   ├── hooks/
│   │   └── useAuth.ts           # Auth state management
│   ├── utils/
│   │   ├── security.ts          # Security utilities
│   │   └── api.ts               # API client with interceptors
│   └── App.tsx
├── package.json
└── tsconfig.json

docs/
├── patterns/
│   ├── authentication.md
│   ├── csrf-protection.md
│   ├── input-validation.md
│   ├── xss-prevention.md
│   └── rate-limiting.md
└── README.md

examples/
├── secure-auth-api.ts
└── secure-form-handling.tsx
```

## Environment Variables

### Backend (.env)

```bash
# Server
NODE_ENV=development
PORT=3001

# JWT
JWT_SECRET=your_secret_key_min_32_chars_long
JWT_EXPIRE=7d

# Bcrypt
BCRYPT_ROUNDS=10

# CORS
CORS_ORIGIN=http://localhost:3000

# Database
MONGO_URI=mongodb://localhost:27017/web-security-db

# Session
SESSION_SECRET=your_session_secret_key_min_32_chars_long
```

### Frontend (.env.local)

```bash
REACT_APP_API_URL=http://localhost:3001/api
```

## API Endpoints

### Authentication

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/register` | POST | Create new account |
| `/api/auth/login` | POST | User login |
| `/api/auth/logout` | POST | User logout |
| `/api/auth/verify` | GET | Verify JWT token |
| `/api/auth/change-password` | POST | Change password |

### CSRF

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/csrf-token` | GET | Get CSRF token |

### Health

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/health` | GET | Health check |

## Testing

### Backend Tests

```bash
cd backend
npm test
```

### Frontend Tests

```bash
cd frontend
npm test
```

### Manual Testing

**Get CSRF Token**:
```bash
curl -b cookies.txt -c cookies.txt http://localhost:3001/api/csrf-token
```

**Register User**:
```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!@#",
    "name": "John Doe"
  }'
```

**Login**:
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "SecurePass123!@#"
  }'
```

## Troubleshooting

### CORS Errors

**Problem**: "Access to XMLHttpRequest blocked by CORS policy"

**Solution**: Check CORS_ORIGIN in backend .env:
```bash
CORS_ORIGIN=http://localhost:3000
```

### CSRF Token Issues

**Problem**: "Invalid CSRF token"

**Solution**: Ensure:
1. Frontend gets token from `/api/csrf-token`
2. Frontend sends token in `X-CSRF-Token` header
3. Backend middleware is applied

### JWT Errors

**Problem**: "Invalid token" or "Token expired"

**Solution**:
1. Verify JWT_SECRET is consistent (min 32 chars)
2. Check token hasn't expired (default 7 days)
3. Verify token in Authorization header format: `Bearer TOKEN`

### Password Validation Failures

**Problem**: "Password does not meet requirements"

**Solution**: Password must have:
- At least 12 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit
- At least one special character (!@#$%^&*, etc)

## Performance Considerations

- **JWT**: Stateless, no database lookup on every request
- **Rate Limiting**: In-memory store for single server, Redis for distributed
- **Caching**: CSRF tokens cached in cookies
- **Database Indexes**: Index email field for faster lookups

## Security Best Practices

1. **HTTPS Only**: Always use HTTPS in production
2. **Environment Secrets**: Never commit .env files
3. **Dependencies**: Run `npm audit` regularly
4. **Logging**: Don't log sensitive data (passwords, tokens)
5. **Error Messages**: Don't expose implementation details
6. **Validation**: Validate on both frontend and backend
7. **Updates**: Keep dependencies up to date
8. **Monitoring**: Log and alert on security events

## References

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [OWASP Cheat Sheets](https://cheatsheetseries.owasp.org/)
- [Node.js Security Guide](https://nodejs.org/en/docs/guides/security/)
- [Express Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [React Security](https://snyk.io/blog/10-react-security-best-practices/)
- [MDN Web Security](https://developer.mozilla.org/en-US/docs/Web/Security)

## Contributing

Found a security issue? Please report responsibly:

1. Don't create a public issue
2. Email security@minionteechs.com
3. Include steps to reproduce
4. Give us time to fix before disclosure

## License

MIT - See LICENSE file

## Support

- **Questions**: Open a GitHub issue
- **Security**: Email security@minionteechs.com
- **Documentation**: See `/docs/patterns/` directory

---

**Happy Secure Coding! 🔒**
