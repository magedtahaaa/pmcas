import type { RequestHandler } from 'express';

/**
 * Local by default: only 127.0.0.1/localhost on the given port are accepted. A hosted deployment
 * names its one public origin (PMCAS_PUBLIC_ORIGIN, e.g. https://pmcas.example.com); that host is
 * then trusted and writes must come from exactly that origin.
 */
export function parsePublicOrigin(value: string | undefined): URL | null {
  if (!value?.trim()) return null;
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol) || url.pathname !== '/' || url.search || url.hash || url.username) {
    throw new Error('PMCAS_PUBLIC_ORIGIN must be an origin such as https://pmcas.example.com');
  }
  return url;
}

export function localHttpSecurity(port: number, production: boolean, publicOrigin: URL | null = null): RequestHandler {
  const hosts = new Set(['127.0.0.1:' + port, 'localhost:' + port]);
  if (publicOrigin) hosts.add(publicOrigin.host);
  const originFor = (host: string) => (publicOrigin && host === publicOrigin.host ? publicOrigin.origin : 'http://' + host);
  return (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (production) {
      if (publicOrigin?.protocol === 'https:') res.setHeader('Strict-Transport-Security', 'max-age=31536000');
      // The consulting track (Next.js) hydrates with inline scripts; everything else keeps script-src 'self'.
      const consulting = req.path === '/consulting' || req.path.startsWith('/consulting/');
      res.setHeader('Content-Security-Policy', [
        "default-src 'self'", consulting ? "script-src 'self' 'unsafe-inline'" : "script-src 'self'", "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'",
        "frame-ancestors 'none'", "base-uri 'none'", "object-src 'none'", "form-action 'self'",
      ].join('; '));
    }
    const host = req.headers.host ?? '';
    if (!hosts.has(host)) {
      res.status(403).json({ error: { code: 'UNTRUSTED_HOST', message: 'Untrusted host.' } });
      return;
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      if (req.get('Sec-Fetch-Site') === 'cross-site' ||
          (req.headers.origin && req.headers.origin !== originFor(host))) {
        res.status(403).json({ error: { code: 'UNTRUSTED_ORIGIN', message: 'Untrusted request origin.' } });
        return;
      }
      // JSON-only applies to the API; consulting pages post forms and server actions (same-origin checked above).
      if (req.path.startsWith('/api/') && !req.is('application/json')) {
        res.status(415).json({ error: { code: 'JSON_REQUIRED', message: 'Use application/json.' } });
        return;
      }
    }
    next();
  };
}
