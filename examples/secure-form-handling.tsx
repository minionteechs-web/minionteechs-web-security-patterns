/**
 * Example: Secure Form Handling in React
 * 
 * This example demonstrates best practices for handling forms securely
 * with validation, XSS prevention, and CSRF protection.
 */

import React, { FormEvent, useState } from 'react';
import {
  escapeHtml,
  isValidEmail,
  isStrongPassword,
  getPasswordStrength,
  sanitizeInput,
} from '../utils/security';
import { authApi } from '../utils/api';
import { useAuth } from '../hooks/useAuth';

/**
 * ========================================
 * SECURE REGISTRATION FORM
 * ========================================
 * 
 * Features:
 * - Real-time password strength validation
 * - Input sanitization
 * - CSRF protection (automatic via API client)
 * - Secure token storage (sessionStorage)
 * - User feedback without leaking info
 */

export const SecureRegistrationForm: React.FC = () => {
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  // UI state
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    feedback: [] as string[],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);

  // Auth state
  const { register, loading, error: authError } = useAuth();

  // ========================================
  // INPUT HANDLERS
  // ========================================

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Only allow letters, spaces, hyphens, apostrophes
    if (/^[a-zA-Z\s'-]*$/.test(value)) {
      setFormData((prev) => ({ ...prev, name: value }));
      // Clear error
      setErrors((prev) => ({ ...prev, name: '' }));
    }
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toLowerCase().trim();
    setFormData((prev) => ({ ...prev, email: value }));
    // Clear error
    setErrors((prev) => ({ ...prev, email: '' }));
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, password: value }));

    // Update password strength in real-time
    const strength = getPasswordStrength(value);
    setPasswordStrength(strength);

    // Clear error
    setErrors((prev) => ({ ...prev, password: '' }));
  };

  const handleConfirmPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, confirmPassword: value }));
    // Clear error
    setErrors((prev) => ({ ...prev, confirmPassword: '' }));
  };

  // ========================================
  // VALIDATION
  // ========================================

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    } else if (formData.name.length > 100) {
      newErrors.name = 'Name cannot exceed 100 characters';
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = 'Invalid email format';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (!isStrongPassword(formData.password)) {
      newErrors.password =
        'Password must be 12+ chars with uppercase, lowercase, numbers, and special characters';
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ========================================
  // SUBMISSION
  // ========================================

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Validate
    if (!validateForm()) {
      return;
    }

    try {
      // Register (API client handles CSRF automatically)
      await register(
        formData.email,
        formData.password,
        formData.name
      );

      // Show success
      setSuccess(true);

      // Clear form
      setFormData({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
      });

      // Redirect after 2 seconds
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 2000);
    } catch (err: any) {
      console.error('Registration error:', err);
      // Error shown in authError state
    }
  };

  // ========================================
  // PASSWORD STRENGTH INDICATOR
  // ========================================

  const getStrengthColor = (): string => {
    if (passwordStrength.score < 40) return 'weak';
    if (passwordStrength.score < 70) return 'medium';
    return 'strong';
  };

  const getStrengthLabel = (): string => {
    if (passwordStrength.score < 40) return 'Weak';
    if (passwordStrength.score < 70) return 'Medium';
    return 'Strong';
  };

  // ========================================
  // RENDER
  // ========================================

  if (success) {
    return (
      <div className="form-success">
        <h2>Registration Successful! 🎉</h2>
        <p>Redirecting to your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="form-container">
      <h2>Create Your Account</h2>
      <form onSubmit={handleSubmit} noValidate>
        {/* Name Field */}
        <div className="form-group">
          <label htmlFor="name">Full Name *</label>
          <input
            id="name"
            type="text"
            value={formData.name}
            onChange={handleNameChange}
            disabled={loading}
            maxLength={100}
            placeholder="John Doe"
            required
            aria-describedby={errors.name ? 'name-error' : undefined}
          />
          {errors.name && (
            <div id="name-error" className="error-message" role="alert">
              {errors.name}
            </div>
          )}
        </div>

        {/* Email Field */}
        <div className="form-group">
          <label htmlFor="email">Email Address *</label>
          <input
            id="email"
            type="email"
            value={formData.email}
            onChange={handleEmailChange}
            disabled={loading}
            maxLength={254}
            placeholder="you@example.com"
            required
            aria-describedby={errors.email ? 'email-error' : undefined}
          />
          {errors.email && (
            <div id="email-error" className="error-message" role="alert">
              {errors.email}
            </div>
          )}
        </div>

        {/* Password Field */}
        <div className="form-group">
          <label htmlFor="password">Password *</label>
          <input
            id="password"
            type="password"
            value={formData.password}
            onChange={handlePasswordChange}
            disabled={loading}
            minLength={12}
            placeholder="Min 12 characters with mixed case, numbers, and symbols"
            required
            aria-describedby={errors.password ? 'password-error' : 'password-strength'}
          />

          {/* Password Strength Indicator */}
          {formData.password && (
            <div id="password-strength" className="password-strength">
              <div className="strength-header">
                <span>Strength: {getStrengthLabel()}</span>
              </div>

              {/* Progress Bar */}
              <div className="strength-bar">
                <div
                  className={`strength-fill ${getStrengthColor()}`}
                  style={{ width: `${passwordStrength.score}%` }}
                ></div>
              </div>

              {/* Feedback List */}
              {passwordStrength.feedback.length > 0 && (
                <div className="strength-feedback">
                  <ul>
                    {passwordStrength.feedback.map((feedback) => (
                      <li key={feedback} className="feedback-item">
                        • {feedback}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {errors.password && (
            <div id="password-error" className="error-message" role="alert">
              {errors.password}
            </div>
          )}
        </div>

        {/* Confirm Password Field */}
        <div className="form-group">
          <label htmlFor="confirmPassword">Confirm Password *</label>
          <input
            id="confirmPassword"
            type="password"
            value={formData.confirmPassword}
            onChange={handleConfirmPasswordChange}
            disabled={loading}
            minLength={12}
            placeholder="Re-enter your password"
            required
            aria-describedby={
              errors.confirmPassword ? 'confirm-error' : undefined
            }
          />
          {errors.confirmPassword && (
            <div
              id="confirm-error"
              className="error-message"
              role="alert"
            >
              {errors.confirmPassword}
            </div>
          )}
        </div>

        {/* API Error */}
        {authError && (
          <div className="error-message alert" role="alert">
            {escapeHtml(authError)}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || passwordStrength.score < 100}
          className="btn-primary"
        >
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>

        {/* Form Footer */}
        <div className="form-footer">
          <p>
            Already have an account?{' '}
            <a href="/login">Sign in</a>
          </p>
        </div>
      </form>
    </div>
  );
};

/**
 * ========================================
 * SECURITY FEATURES
 * ========================================
 * 
 * ✅ Input Validation:
 *    - Email format checking
 *    - Password strength validation
 *    - Name pattern matching
 *    - Real-time feedback
 * 
 * ✅ XSS Prevention:
 *    - Escape HTML in error messages: escapeHtml(error)
 *    - No dangerouslySetInnerHTML
 *    - Content Security Policy headers (backend)
 * 
 * ✅ CSRF Protection:
 *    - API client adds token automatically
 *    - SameSite cookie attribute
 *    - Token validation on backend
 * 
 * ✅ Secure Storage:
 *    - Token stored in sessionStorage (cleared on close)
 *    - No localStorage for sensitive data
 *    - HttpOnly cookies prevent JavaScript access
 * 
 * ✅ User Feedback:
 *    - Real-time password strength
 *    - Clear validation messages
 *    - No implementation details leaked
 *    - Accessibility with aria attributes
 * 
 * ========================================
 * TESTING
 * ========================================
 * 
 * # Valid registration
 * - Name: Jane Doe
 * - Email: jane@example.com
 * - Password: MySecurePass123!@#
 * 
 * # Invalid password (too short)
 * - Password: Test123!
 * 
 * # Weak password (no special char)
 * - Password: MySecurePass123
 * 
 * # Non-matching passwords
 * - Password: MySecurePass123!@#
 * - Confirm: MySecurePass123!@
 * 
 * # XSS attempt in name
 * - Name: <img src=x onerror="alert(1)">
 * Result: Input validation prevents HTML characters
 */
