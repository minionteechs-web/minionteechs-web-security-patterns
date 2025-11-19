import { useState, useCallback } from 'react';
import { secureStorage, isStrongPassword, getPasswordStrength } from '../utils/security';
import { authApi } from '../utils/api';

interface AuthState {
  isAuthenticated: boolean;
  user: any | null;
  loading: boolean;
  error: string | null;
}

/**
 * useAuth hook - Manages authentication state and operations
 */
export const useAuth = () => {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: !!secureStorage.getToken(),
    user: null,
    loading: false,
    error: null,
  });

  const register = useCallback(
    async (email: string, password: string, name: string) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        if (!isStrongPassword(password)) {
          throw new Error('Password does not meet strength requirements');
        }

        const data = await authApi.register(email, password, name);
        secureStorage.setToken(data.token);

        setState({
          isAuthenticated: true,
          user: data.user,
          loading: false,
          error: null,
        });

        return data;
      } catch (err: any) {
        const error = err.response?.data?.error || err.message;
        setState((prev) => ({ ...prev, loading: false, error }));
        throw err;
      }
    },
    []
  );

  const login = useCallback(
    async (email: string, password: string) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        const data = await authApi.login(email, password);
        secureStorage.setToken(data.token);

        setState({
          isAuthenticated: true,
          user: data.user,
          loading: false,
          error: null,
        });

        return data;
      } catch (err: any) {
        const error = err.response?.data?.error || err.message;
        setState((prev) => ({ ...prev, loading: false, error }));
        throw err;
      }
    },
    []
  );

  const logout = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));

    try {
      await authApi.logout();
      secureStorage.removeToken();

      setState({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: null,
      });
    } catch (err: any) {
      console.error('Logout error:', err);
      // Clear local state anyway
      secureStorage.removeToken();
      setState({
        isAuthenticated: false,
        user: null,
        loading: false,
        error: null,
      });
    }
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        if (!isStrongPassword(newPassword)) {
          throw new Error('New password does not meet strength requirements');
        }

        const data = await authApi.changePassword(currentPassword, newPassword);

        setState((prev) => ({ ...prev, loading: false, error: null }));
        return data;
      } catch (err: any) {
        const error = err.response?.data?.error || err.message;
        setState((prev) => ({ ...prev, loading: false, error }));
        throw err;
      }
    },
    []
  );

  return {
    ...state,
    register,
    login,
    logout,
    changePassword,
    passwordStrength: getPasswordStrength,
  };
};

/**
 * usePasswordStrength hook - Tracks password strength in real-time
 */
export const usePasswordStrength = (password: string) => {
  return getPasswordStrength(password);
};
