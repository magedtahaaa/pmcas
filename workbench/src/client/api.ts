import { registerReferences, clearReferences } from './references.ts';
import { clearProtectedUserText, protectUserText } from './localize.ts';
export class ApiError extends Error {
  status: number;
  code: string;
  correlationId?: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, correlationId?: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.correlationId = correlationId;
    this.details = details;
  }
}

// Held strictly in JS memory (never localStorage or sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryToken = token;
  if (token === null) {
    clearReferences();
    clearProtectedUserText();
  }
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers ?? {});
  if (init.method && !['GET', 'HEAD'].includes(init.method.toUpperCase()) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('Content-Type') && init.body && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(path, { ...init, headers });
  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    if (contentType.includes('application/json')) {
      const errBody = await res.json();
      const err = errBody?.error;
      throw new ApiError(
        res.status,
        err?.code ?? 'REQUEST_FAILED',
        err?.message ?? `Request failed (${res.status})`,
        err?.correlationId,
        err?.details
      );
    }
    throw new ApiError(res.status, 'REQUEST_FAILED', await res.text());
  }

  if (contentType.includes('application/json')) {
    const data = await res.json();
    registerReferences(data);
    protectUserText(data);
    return data as T;
  }
  return (await res.text()) as unknown as T;
}

export async function downloadAuthorizedFile(path: string, fallbackFileName: string) {
  const headers = new Headers({ 'Accept-Language': document.documentElement.lang || 'ar' });
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }
  const res = await fetch(path, { headers });
  if (!res.ok) {
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const errBody = await res.json();
      throw new ApiError(
        res.status,
        errBody?.error?.code ?? 'DOWNLOAD_FAILED',
        errBody?.error?.message ?? 'Download failed.'
      );
    }
    throw new ApiError(res.status, 'DOWNLOAD_FAILED', 'Download failed.');
  }
  const blob = await res.blob();
  const disposition = res.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : fallbackFileName;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
