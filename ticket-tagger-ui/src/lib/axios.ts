import axios from 'axios';
import toast from 'react-hot-toast';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30s — AI classification can take a few seconds
});

// ── Request interceptor: attach API key ────────────────────────────────────────
apiClient.interceptors.request.use(
  (config) => {
    const apiKey = import.meta.env.VITE_API_KEY;
    if (apiKey) {
      config.headers['X-API-Key'] = apiKey;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ── Response interceptor: surface errors as toasts ────────────────────────────
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ??
      error?.message ??
      'An unexpected error occurred';

    // Don't toast on abort/cancel
    if (!axios.isCancel(error)) {
      toast.error(String(message), { duration: 5000 });
    }

    return Promise.reject(error);
  },
);

export default apiClient;
