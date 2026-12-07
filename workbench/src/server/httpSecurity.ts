import type { RequestHandler } from 'express';

// This runtime is explicitly local. A hosted deployment needs a separate trusted-origin configuration.
export function localHttpSecurity(port: number, production: boolean): RequestHandler {
  const hosts = new Set(['127.0.0.1:' + port, 'localhost:' + port]);
  return (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (production) {
      res.setHeader('Content-Security-Policy', [
        "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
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
          (req.headers.origin && req.headers.origin !== 'http://' + host)) {
        res.status(403).json({ error: { code: 'UNTRUSTED_ORIGIN', message: 'Untrusted request origin.' } });
        return;
      }
      if (!req.is('application/json')) {
        res.status(415).json({ error: { code: 'JSON_REQUIRED', message: 'Use application/json.' } });
        return;
      }
    }
    next();
  };
}
