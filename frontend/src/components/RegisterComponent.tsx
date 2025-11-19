import React, { FormEvent, useState } from 'react';
import { escapeHtml, isValidEmail, isStrongPassword, getPasswordStrength } from '../utils/security';
import { useAuth } from '../hooks/useAuth';

/**
 * Secure Register Component
 * - Password strength validation
 * - Input sanitization
 * - CSRF protection via API client
 */
export const RegisterComponent: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, feedback: [] as string[] });

  const { register, loading, error } = useAuth();

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setPasswordStrength(getPasswordStrength(value));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Validate input
    if (!name || name.length < 2) {
      alert('Name must be at least 2 characters');
      return;
    }

    if (!isValidEmail(email)) {
      alert('Invalid email format');
      return;
    }

    if (!isStrongPassword(password)) {
      alert('Password does not meet strength requirements');
      return;
    }

    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    try {
      await register(email, password, name);
      // Redirect handled by useAuth hook
    } catch (err) {
      console.error('Registration failed:', err);
    }
  };

  const getStrengthColor = () => {
    if (passwordStrength.score < 40) return 'weak';
    if (passwordStrength.score < 70) return 'medium';
    return 'strong';
  };

  return (
    <div className="register-container">
      <h2>Create Account</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="name">Full Name:</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
            autoComplete="name"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">Email:</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.toLowerCase())}
            disabled={loading}
            autoComplete="email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password:</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => handlePasswordChange(e.target.value)}
            disabled={loading}
            autoComplete="new-password"
            required
          />
          {password && (
            <div className={`password-strength ${getStrengthColor()}`}>
              <div className="strength-bar">
                <div style={{ width: `${passwordStrength.score}%` }}></div>
              </div>
              <div className="strength-feedback">
                {passwordStrength.feedback.map((feedback, idx) => (
                  <div key={idx}>• {feedback}</div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword">Confirm Password:</label>
          <input
            id="confirmPassword"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={loading}
            autoComplete="new-password"
            required
          />
        </div>

        {error && <div className="error-message">{escapeHtml(error)}</div>}

        <button type="submit" disabled={loading || passwordStrength.score < 100}>
          {loading ? 'Creating Account...' : 'Register'}
        </button>
      </form>
    </div>
  );
};
