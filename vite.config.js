import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  let origin = '';
  if (url) {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
      throw new Error('Supabase must use an HTTPS origin.');
    }
    origin = parsed.origin;
  }
  if (key) {
    let role;
    try { role = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role; } catch { /* Not a legacy JWT. */ }
    if (!key.startsWith('sb_publishable_') && role !== 'anon') {
      throw new Error('Only a Supabase publishable or legacy anon key may be bundled.');
    }
  }
  const policy = [
    "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:", "font-src 'self'", "object-src 'none'",
    "base-uri 'none'", "form-action 'self'",
    "connect-src 'self'" + (origin ? ' ' + origin + ' ' + origin.replace('https:', 'wss:') : ''),
  ].join('; ');
  return {
  plugins: [react(), {
    name: 'cashflow-production-security',
    apply: 'build',
    transformIndexHtml() {
      return [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
        { tag: 'meta', attrs: { name: 'referrer', content: 'strict-origin-when-cross-origin' }, injectTo: 'head-prepend' },
      ];
    },
  }],
  base: process.env.GITHUB_ACTIONS === 'true'
    ? '/' + (process.env.GITHUB_REPOSITORY || '').split('/')[1] + '/'
    : '/',
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  };
});
