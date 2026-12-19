export const dynamic = 'force-dynamic';
export const maxDuration = 90;

async function relay(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const endpoint = process.env.XARIDSCAN_GATEWAY_URL;
  const key = process.env.XARIDSCAN_GATEWAY_KEY;
  if (!endpoint || !key) return Response.json({ detail: 'XaridScan API is unavailable.' }, { status: 503 });

  const { path } = await context.params;
  const upstreamUrl = new URL(`/api/${path.map(encodeURIComponent).join('/')}`, endpoint);
  upstreamUrl.search = new URL(request.url).search;
  const headers = new Headers({ 'x-xaridscan-gateway-key': key });
  for (const name of ['authorization', 'content-type']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers,
      body: request.method === 'POST' ? await request.arrayBuffer() : undefined,
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(80000),
    });
    if (upstream.status >= 300 && upstream.status < 400) return new Response(null, { status: 502 });
    const responseHeaders = new Headers({ 'cache-control': 'private, no-store' });
    for (const name of ['content-type', 'www-authenticate']) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return Response.json({ detail: 'XaridScan API is unavailable.' }, { status: 502 });
  }
}

export { relay as GET, relay as POST, relay as HEAD };
