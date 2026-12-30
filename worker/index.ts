interface KVNamespaceLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  list(options?: {
    prefix?: string;
    limit?: number;
    cursor?: string;
  }): Promise<{ keys: Array<{ name: string }>; list_complete?: boolean; cursor?: string }>;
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

function jsonRes(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...(extraHeaders ?? {}) },
  });
}

async function countOnlineSessions(kv: KVNamespaceLike): Promise<number> {
  let total = 0;
  let cursor: string | undefined;
  for (let page = 0; page < 5; page++) {
    const listed = await kv.list({ prefix: 'online:', limit: 1000, cursor });
    total += listed.keys.length;
    if (listed.list_complete !== false || !listed.cursor) break;
    cursor = listed.cursor;
  }
  return total;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // POST /api/online -> register active player heartbeat (150s TTL) & return live online count
    if (url.pathname === '/api/online' && request.method === 'POST') {
      const headers = { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' };
      if (!env.MAMAK_SAVES) {
        return jsonRes({ ok: false, online: null }, 200, headers);
      }
      try {
        const body = (await request.json().catch(() => ({}))) as { id?: string };
        const rawId = (body?.id ?? '').trim();
        const sessionId = /^[a-zA-Z0-9_-]{8,40}$/.test(rawId)
          ? rawId
          : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        await env.MAMAK_SAVES.put(`online:${sessionId}`, '1', { expirationTtl: 150 });
        const online = Math.max(1, await countOnlineSessions(env.MAMAK_SAVES));
        return jsonRes({ ok: true, online, updatedAt: Date.now() }, 200, headers);
      } catch {
        return jsonRes({ ok: false, online: null }, 500, headers);
      }
    }

    // GET /api/online -> read live online player count without adding a heartbeat
    if (url.pathname === '/api/online' && request.method === 'GET') {
      const headers = { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' };
      if (!env.MAMAK_SAVES) {
        return jsonRes({ ok: false, online: null }, 200, headers);
      }
      try {
        const online = await countOnlineSessions(env.MAMAK_SAVES);
        return jsonRes({ ok: true, online, updatedAt: Date.now() }, 200, headers);
      } catch {
        return jsonRes({ ok: false, online: null }, 500, headers);
      }
    }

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
