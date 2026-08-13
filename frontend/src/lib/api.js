const API_URL = import.meta.env.VITE_API_URL || '/api';

/**
 * Custom fetch wrapper with credentials for cookie-based JWT support & auth headers.
 */
export const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem('phishguard_token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (response.status === 401 && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/register')) {
    // Attempt automatic refresh token call if access token expired
    try {
      const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        if (refreshData.accessToken) {
          localStorage.setItem('phishguard_token', refreshData.accessToken);
          // Retry original request with new token
          headers['Authorization'] = `Bearer ${refreshData.accessToken}`;
          const retryRes = await fetch(`${API_URL}${endpoint}`, {
            ...options,
            headers,
            credentials: 'include',
          });
          return retryRes;
        }
      }
    } catch (e) {
      // Clear token on failed refresh
      localStorage.removeItem('phishguard_token');
    }
  }

  return response;
};
