const DEFAULT_API_BASE = process.env.NODE_ENV === 'development'
  ? 'http://localhost:5000'
  : 'https://koombo-back.onrender.com';

function normalizeApiBase(value?: string): string {
  return String(value || DEFAULT_API_BASE)
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/i, '');
}

export const API_BASE_URL = normalizeApiBase(
  process.env.NEXT_PUBLIC_API_BASE ||
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL
);

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}
