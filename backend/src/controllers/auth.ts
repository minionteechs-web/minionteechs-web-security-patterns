import { Request, Response } from 'express';
import { body, validationResult, query } from 'express-validator';
import { generateToken, verifyToken, hashPassword, comparePassword, isStrongPassword } from '../services/auth';
import { sanitizeInput, isValidEmail } from '../utils/security';

/**
 * User registration controller
 */
export const register = [
  // Input validation
  body('email')
    .trim()
    .toLowerCase()
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 12 })
    .withMessage('Password must be at least 12 characters')
    .custom((password) => {
      if (!isStrongPassword(password)) {
        throw new Error(
          'Password must contain uppercase, lowercase, numbers, and special characters'
        );
      }
      return true;
    }),
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage('Name contains invalid characters'),

  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, name } = req.body;

      // Check if user already exists (would query database)
      // const existingUser = await User.findOne({ email });
      // if (existingUser) {
      //   return res.status(409).json({ error: 'Email already registered' });
      // }

      // Hash password
      const hashedPassword = await hashPassword(password);

      // Create user (would save to database)
      // const user = await User.create({
      //   email,
      //   name: sanitizeInput(name),
      //   password: hashedPassword,
      // });

      // Generate JWT token
      const token = generateToken({
        userId: 'user_id', // Would be actual user ID from database
        email,
      });

      res.status(201).json({
        message: 'User registered successfully',
        token,
        user: {
          email,
          name: sanitizeInput(name),
        },
      });
    } catch (err: any) {
      console.error('Registration error:', err);
      res.status(500).json({ error: 'Registration failed' });
    }
  },
];

/**
 * User login controller
 */
export const login = [
  body('email')
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Valid email is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),

  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      // Find user by email (would query database)
      // const user = await User.findOne({ email });
      // if (!user) {
      //   return res.status(401).json({ error: 'Invalid credentials' });
      // }

      // Compare password
      // const passwordMatch = await comparePassword(password, user.password);
      // if (!passwordMatch) {
      //   return res.status(401).json({ error: 'Invalid credentials' });
      // }

      // Generate JWT token
      const token = generateToken({
        userId: 'user_id', // Would be actual user ID from database
        email,
      });

      // Set secure HTTP-only cookie
      res.cookie('authToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.json({
        message: 'Login successful',
        token,
      });
    } catch (err: any) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Login failed' });
    }
  },
];

/**
 * Logout controller
 */
export const logout = (req: Request, res: Response) => {
  try {
    res.clearCookie('authToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    res.json({ message: 'Logout successful' });
  } catch (err: any) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Logout failed' });
  }
};

/**
 * Verify token controller
 */
export const verifyTokenController = (req: Request, res: Response) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const payload = verifyToken(token);

    res.json({
      valid: true,
      payload,
    });
  } catch (err: any) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

/**
 * Change password controller
 */
export const changePassword = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 12 })
    .withMessage('Password must be at least 12 characters')
    .custom((password) => {
      if (!isStrongPassword(password)) {
        throw new Error(
          'Password must contain uppercase, lowercase, numbers, and special characters'
        );
      }
      return true;
    }),

  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { currentPassword, newPassword } = req.body;

      // Get user from database (would be from authenticated session)
      // const user = await User.findById(req.user.id);
      // if (!user) {
      //   return res.status(404).json({ error: 'User not found' });
      // }

      // Verify current password
      // const passwordMatch = await comparePassword(currentPassword, user.password);
      // if (!passwordMatch) {
      //   return res.status(401).json({ error: 'Current password is incorrect' });
      // }

      // Hash new password
      const hashedPassword = await hashPassword(newPassword);

      // Update user password (would save to database)
      // await User.findByIdAndUpdate(req.user.id, { password: hashedPassword });

      res.json({ message: 'Password changed successfully' });
    } catch (err: any) {
      console.error('Change password error:', err);
      res.status(500).json({ error: 'Password change failed' });
    }
  },
];
