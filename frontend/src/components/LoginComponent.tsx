import React, { FormEvent, useState } from 'react';
import { escapeHtml, isValidEmail, isStrongPassword, getPasswordStrength } from '../utils/security';
import { useAuth } from '../hooks/useAuth';

/**
 * Secure Login Component
 * - Prevents CSRF attacks
 * - Validates input
 * - Securely handles tokens
 */
export const LoginComponent: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, loading, error } = useAuth();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Validate input
    if (!isValidEmail(email)) {
      alert('Invalid email format');
      return;
    }

    if (!password) {
      alert('Password is required');
      return;
    }

    try {
      await login(email, password);
      // Redirect handled by useAuth hook
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  return (
    <div className="login-container">
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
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
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            autoComplete="current-password"
            required
          />
        </div>

        {error && <div className="error-message">{escapeHtml(error)}</div>}

        <button type="submit" disabled={loading}>
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
};
