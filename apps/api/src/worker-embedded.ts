import { site } from '../.site/index';
import api from './worker';

/** The same Worker, serving the website from its own code instead of Cloudflare's asset store. */
export default {
  fetch(request: Request, env: unknown, ctx: ExecutionContext): Response | Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/v1/')) return api.fetch(request, env as never, ctx);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Not allowed', { status: 405 });
    const name = decodeSafe(pathname);
    const file = site[name] ?? (/\.\w+$/.test(name) ? undefined : site['/index.html']);
    if (!file) return new Response('Not found', { status: 404 });
    const headers = { 'content-type': file.type, etag: file.tag, 'cache-control': file.fixed ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' };
    if (request.headers.get('if-none-match')?.replace(/^W\//, '') === file.tag) return new Response(null, { status: 304, headers });
    return new Response(request.method === 'HEAD' ? null : file.body, { headers });
  },
};

function decodeSafe(path: string): string {
  try { return decodeURIComponent(path); } catch { return path; }
}
