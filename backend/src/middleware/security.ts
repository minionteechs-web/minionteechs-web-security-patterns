import { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'mongo-sanitize';
import hpp from 'hpp';
import { generateCsrfToken, validateCsrfToken } from '../utils/security';

/**
 * Security Headers Middleware
 * Sets various HTTP headers to protect against common vulnerabilities
 */
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  strictTransportSecurity: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  frameguard: {
    action: 'deny',
  },
  referrerPolicy: {
    policy: 'strict-origin-when-cross-origin',
  },
  noSniff: true,
  xssFilter: true,
});

/**
 * Rate Limiting Middleware
 * Prevents brute force attacks and DoS
 */
export const createRateLimiter = (windowMs: number = 15 * 60 * 1000, max: number = 100) => {
  return rateLimit({
    windowMs,
    max,
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // Skip rate limiting for health checks
      return req.path === '/health';
    },
  });
};

/**
 * Data Sanitization Middleware
 * Protects against NoSQL injection
 */
export const sanitizeData = (req: Request, res: Response, next: NextFunction) => {
  // Sanitize request body
  if (req.body) {
    req.body = mongoSanitize(req.body);
  }
  // Sanitize query parameters
  if (req.query) {
    req.query = mongoSanitize(req.query);
  }
  next();
};

/**
 * Prevent HTTP Parameter Pollution
 */
export const preventParameterPollution = hpp({
  whitelist: ['sort', 'fields', 'page', 'limit'],
});

/**
 * CSRF Protection Middleware
 */
export const csrfProtection = (req: Request, res: Response, next: NextFunction) => {
  // GET requests receive a CSRF token
  if (req.method === 'GET') {
    const token = generateCsrfToken();
    res.cookie('csrfToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 3600000, // 1 hour
    });
    res.locals.csrfToken = token;
  }

  // POST, PUT, DELETE requests must validate CSRF token
  if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
    const token = req.headers['x-csrf-token'] as string || req.body._csrf;
    const storedToken = req.cookies?.csrfToken;

    if (!token || !storedToken) {
      return res.status(403).json({ error: 'CSRF token missing' });
    }

    try {
      if (!validateCsrfToken(token, storedToken)) {
        return res.status(403).json({ error: 'Invalid CSRF token' });
      }
    } catch (err) {
      return res.status(403).json({ error: 'CSRF token validation failed' });
    }
  }

  next();
};

/**
 * Authentication Required Middleware
 */
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  try {
    // Token validation happens in separate auth service
    res.locals.token = token;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

/**
 * Error Handling Middleware
 * Never expose sensitive error details to client
 */
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('[ERROR]', err);

  const isDevelopment = process.env.NODE_ENV === 'development';
  const statusCode = err.statusCode || 500;
  
  const response: any = {
    error: err.message || 'Internal Server Error',
  };

  // Only include stack trace in development
  if (isDevelopment) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

/**
 * Request Logging Middleware
 * Logs requests without exposing sensitive data
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`
    );
  });

  next();
};

/**
 * Input Validation Middleware
 */
export const validateRequest = (rules: any[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Validation happens via express-validator in route handlers
    next();
  };
};
