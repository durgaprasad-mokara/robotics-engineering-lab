import type { NextConfig } from 'next';
const dev = process.env.NODE_ENV !== 'production';
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://www.youtube.com https://s.ytimg.com${dev ? " 'unsafe-eval'" : ''}`, "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net", "font-src 'self' data: https://fonts.gstatic.com https://cdn.jsdelivr.net", "img-src 'self' data: blob: https://i.ytimg.com", "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com", "worker-src 'self' blob:", "connect-src 'self' https://cdn.jsdelivr.net", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'"].join('; ');
const config: NextConfig = {
  reactStrictMode: true, poweredByHeader: false,
  async headers() { return [{ source: '/:path*', headers: [{ key: 'Content-Security-Policy', value: csp }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'Permissions-Policy', value: 'serial=(self), microphone=(self), camera=(), geolocation=()' }] }]; },
};
export default config;
