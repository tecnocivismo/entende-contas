const UPSTREAM = 'https://plataformamunicipal.com.br/api/v1/';
const ALLOWED_PATHS = new Set([
  'municipios/2108603',
  'municipios/2108603/fiscal',
  'municipios/2108603/emendas',
]);

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export async function onRequest(context) {
  const { request, params } = context;
  const url = new URL(request.url);

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Método não permitido' }, 405, { Allow: 'GET, OPTIONS' });
  }

  if (url.search) {
    return jsonResponse({ error: 'Parâmetros de consulta não são aceitos' }, 400);
  }

  const segments = params && Array.isArray(params.path) ? params.path : [];
  if (segments.some(segment => typeof segment !== 'string')) {
    return jsonResponse({ error: 'Rota não encontrada' }, 404);
  }
  const path = segments.join('/');
  if (!ALLOWED_PATHS.has(path)) {
    return jsonResponse({ error: 'Rota não encontrada' }, 404);
  }

  try {
    const response = await fetch(new URL(path, UPSTREAM).toString(), {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const contentType = response.headers.get('Content-Type') || '';
    const body = await response.text();
    if (!/\bapplication\/(?:[\w.+-]*\+)?json\b/i.test(contentType)) {
      return jsonResponse({ error: 'Resposta inválida da fonte de dados' }, 502);
    }

    let payload;
    try {
      payload = JSON.parse(body);
    } catch (_) {
      return jsonResponse({ error: 'Resposta inválida da fonte de dados' }, 502);
    }

    if (!response.ok) {
      return jsonResponse({ error: 'Fonte de dados indisponível' }, 502, { 'Cache-Control': 'no-store' });
    }

    return jsonResponse(payload, 200, { 'Cache-Control': 'public, max-age=300' });
  } catch (_) {
    return jsonResponse({ error: 'Falha ao buscar dados' }, 502, { 'Cache-Control': 'no-store' });
  }
}
