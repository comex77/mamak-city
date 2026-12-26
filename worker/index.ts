interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  MAMAK_SAVES?: KVNamespaceLike;
}

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateShortCode(): string {
  let out = 'MAMAK-';
  for (let i = 0; i < 6; i++) {
    out += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return out;
}

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // POST /api/cloud-save -> store save payload under a short 6-letter code in Cloudflare KV
    if (url.pathname === '/api/cloud-save' && request.method === 'POST') {
      if (!env.MAMAK_SAVES) {
        return jsonRes(
          {
            ok: false,
            error:
              'Bind a KV namespace named MAMAK_SAVES in Cloudflare Workers Settings to enable 6-letter Cloud Codes (Offline MC6 Save Codes work right now!).',
          },
          503
        );
      }
      try {
        const body = (await request.json()) as { code?: string | null; payload?: string };
        const payload = body?.payload ?? '';
        if (!payload || payload.length > 64000) {
          return jsonRes({ ok: false, error: 'Invalid save payload size.' }, 400);
        }
        const rawCode = (body.code ?? '').trim().toUpperCase();
        const code = /^MAMAK-[A-Z0-9]{6}$/.test(rawCode) ? rawCode : generateShortCode();
        await env.MAMAK_SAVES.put(`save:${code}`, payload);
        return jsonRes({ ok: true, code });
      } catch {
        return jsonRes({ ok: false, error: 'Failed to store cloud save.' }, 500);
      }
    }

    // GET /api/cloud-save/:code -> retrieve save payload from Cloudflare KV
    if (url.pathname.startsWith('/api/cloud-save/') && request.method === 'GET') {
      if (!env.MAMAK_SAVES) {
        return jsonRes(
          {
            ok: false,
            error: 'Cloud Save KV (MAMAK_SAVES) is not bound yet. Paste an MC6-... Save Code instead!',
          },
          503
        );
      }
      const code = decodeURIComponent(url.pathname.slice('/api/cloud-save/'.length))
        .trim()
        .toUpperCase();
      if (!/^MAMAK-[A-Z0-9]{4,8}$/.test(code)) {
        return jsonRes({ ok: false, error: 'Invalid code format. Example: MAMAK-K7P4X2' }, 400);
      }
      const payload = await env.MAMAK_SAVES.get(`save:${code}`);
      if (!payload) {
        return jsonRes({ ok: false, error: `No cloud save found for ${code}.` }, 404);
      }
      return jsonRes({ ok: true, payload });
    }

    // All other requests -> serve static Vite SPA assets
    return env.ASSETS.fetch(request);
  },
};
