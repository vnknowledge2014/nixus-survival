export const config = {
  runtime: 'edge',
};

const PROXY_PREFIX = '/api/ollama-cloud';
const UPSTREAM_ORIGIN = 'https://ollama.com';
const ALLOWED_SUBPATHS = new Set([
  '/api/tags',
  '/api/chat',
  '/api/generate',
  '/v1/models',
  '/v1/chat/completions',
]);

function jsonError(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const subpath = url.pathname.startsWith(PROXY_PREFIX)
    ? url.pathname.slice(PROXY_PREFIX.length)
    : url.pathname;

  if (!ALLOWED_SUBPATHS.has(subpath)) {
    return jsonError(403, `Subpath not allowed: ${subpath || '/'}`);
  }

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        Allow: 'GET, POST, OPTIONS',
        'Cache-Control': 'no-store',
      },
    });
  }

  if (request.method !== 'GET' && request.method !== 'POST' && request.method !== 'HEAD') {
    return jsonError(405, `Method not allowed: ${request.method}`);
  }

  const forwardHeaders = new Headers();
  const authorization = request.headers.get('authorization');
  if (authorization) {
    forwardHeaders.set('Authorization', authorization);
  }
  const contentType = request.headers.get('content-type');
  if (contentType) {
    forwardHeaders.set('Content-Type', contentType);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD' && request.body !== null;
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(`${UPSTREAM_ORIGIN}${subpath}`, {
      method: request.method,
      headers: forwardHeaders,
      body,
    });

    const responseHeaders = new Headers();
    const upstreamType = upstream.headers.get('content-type');
    if (upstreamType) {
      responseHeaders.set('Content-Type', upstreamType);
    }
    responseHeaders.set('Cache-Control', 'no-store');

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return jsonError(502, 'Upstream Ollama Cloud request failed');
  }
}
