/**
 * Security utilities for frontend
 * Prevents XSS, handles tokens securely, etc.
 */

/**
 * Escape HTML to prevent XSS
 */
export const escapeHtml = (text: string): string => {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
    '/': '&#x2F;',
  };
  return text.replace(/[&<>"'/]/g, (char) => map[char]);
};

/**
 * Sanitize user input
 */
export const sanitizeInput = (input: string): string => {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [] });
};

/**
 * Get CSRF token from cookie
 */
export const getCsrfToken = (): string | null => {
  const name = 'csrfToken=';
  const decodedCookie = decodeURIComponent(document.cookie);
  const cookieArray = decodedCookie.split(';');

  for (const cookie of cookieArray) {
    let c = cookie.trim();
    if (c.indexOf(name) === 0) {
      return c.substring(name.length, c.length);
    }
  }
  return null;
};

/**
 * Store sensitive data securely (SessionStorage vs LocalStorage)
 * Use SessionStorage for auth tokens - cleared when browser closes
 */
export const secureStorage = {
  setToken: (token: string): void => {
    // Use sessionStorage instead of localStorage for sensitive data
    sessionStorage.setItem('authToken', token);
  },

  getToken: (): string | null => {
    return sessionStorage.getItem('authToken');
  },

  removeToken: (): void => {
    sessionStorage.removeItem('authToken');
  },

  setCSRFToken: (token: string): void => {
    sessionStorage.setItem('csrfToken', token);
  },

  getCSRFToken: (): string | null => {
    return sessionStorage.getItem('csrfToken');
  },
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254;
};

/**
 * Validate URL format
 */
export const isValidUrl = (urlString: string): boolean => {
  try {
    new URL(urlString);
    return true;
  } catch {
    return false;
  }
};

/**
 * Check if URL is safe (not javascript: or data:)
 */
export const isSafeUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url, window.location.origin);
    const protocol = parsed.protocol;

    // Prevent javascript: and data: URLs
    if (protocol === 'javascript:' || protocol === 'data:') {
      return false;
    }

    // Only allow http and https
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Validate password strength
 */
export const isStrongPassword = (password: string): boolean => {
  if (password.length < 12) return false;
  if (!/[A-Z]/.test(password)) return false;
  if (!/[a-z]/.test(password)) return false;
  if (!/\d/.test(password)) return false;
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) return false;
  return true;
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
 * Generate nonce for inline scripts
 */
export const generateNonce = (): string => {
  return Math.random().toString(36).substring(2, 15) +
         Math.random().toString(36).substring(2, 15);
};

// Note: DOMPurify is imported from CDN in HTML
declare const DOMPurify: any;
