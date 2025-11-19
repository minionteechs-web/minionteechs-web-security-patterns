import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

interface TokenPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

/**
 * Generate JWT Token
 */
export const generateToken = (payload: Omit<TokenPayload, 'iat' | 'exp'>): string => {
  const secret = process.env.JWT_SECRET;
  
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }

  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
    algorithm: 'HS256',
  });
};

/**
 * Verify JWT Token
 */
export const verifyToken = (token: string): TokenPayload => {
  const secret = process.env.JWT_SECRET;
  
  if (!secret) {
    throw new Error('JWT_SECRET not configured');
  }

  return jwt.verify(token, secret, {
    algorithms: ['HS256'],
  }) as TokenPayload;
};

/**
 * Hash password using bcrypt
 */
export const hashPassword = async (password: string, rounds: number = 10): Promise<string> => {
  return bcrypt.hash(password, rounds);
};

/**
 * Compare password with hash
 */
export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

/**
 * Validate password strength
 * - At least 12 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one digit
 * - At least one special character
 */
export const isStrongPassword = (password: string): boolean => {
  if (password.length < 12) {
    return false;
  }

  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);

  return hasUpperCase && hasLowerCase && hasDigit && hasSpecialChar;
};

/**
 * Get password strength score
 */
export const getPasswordStrength = (password: string): {
  score: number;
  feedback: string[];
} => {
  const feedback: string[] = [];
  let score = 0;

  if (password.length >= 12) score += 20;
  else if (password.length >= 8) score += 10;
  else feedback.push('Password should be at least 12 characters');

  if (/[A-Z]/.test(password)) score += 20;
  else feedback.push('Add uppercase letters');

  if (/[a-z]/.test(password)) score += 20;
  else feedback.push('Add lowercase letters');

  if (/\d/.test(password)) score += 20;
  else feedback.push('Add numbers');

  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score += 20;
  else feedback.push('Add special characters');

  return { score, feedback };
};

/**
 * Refresh token
 */
export const refreshToken = (expiredToken: string): string => {
  try {
    // Decode without verification to get payload
    const decoded = jwt.decode(expiredToken) as TokenPayload;
    
    if (!decoded) {
      throw new Error('Invalid token format');
    }

    // Remove old iat and exp
    const { iat, exp, ...payload } = decoded;

    return generateToken(payload);
  } catch (err) {
    throw new Error('Token refresh failed');
  }
};
