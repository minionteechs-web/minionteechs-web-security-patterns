import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import {
  securityHeaders,
  createRateLimiter,
  sanitizeData,
  preventParameterPollution,
  csrfProtection,
  errorHandler,
  requestLogger,
} from './middleware/security';
import * as authController from './controllers/auth';

const app: Express = express();
const port = process.env.PORT || 3001;

// ===== Middleware =====

// Request logging
app.use(requestLogger);

// Security headers
app.use(securityHeaders);

// CORS Configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
}));

// Rate limiting
app.use(createRateLimiter());

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parsing
app.use(cookieParser());

// Data sanitization
app.use(sanitizeData);

// Prevent HTTP Parameter Pollution
app.use(preventParameterPollution);

// CSRF Protection
app.use(csrfProtection);

// ===== Routes =====

/**
 * Health check endpoint
 */
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Get CSRF token
 */
app.get('/api/csrf-token', (req: Request, res: Response) => {
  const csrfToken = res.locals.csrfToken;
  res.json({ csrfToken });
});

/**
 * Authentication routes
 */
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.post('/api/auth/logout', authController.logout);
app.get('/api/auth/verify', authController.verifyTokenController);
app.post('/api/auth/change-password', authController.changePassword);

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Not Found' });
});

// ===== Error Handling =====
app.use(errorHandler);

// ===== Server Startup =====
app.listen(port, () => {
  console.log(`🔒 Security Patterns Server running on port ${port}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
